package com.gestionloyer.service;

import com.gestionloyer.model.ContratLocation;
import com.gestionloyer.model.Paiement;
import com.gestionloyer.repository.ContratLocationRepository;
import com.gestionloyer.repository.PaiementRepository;
import org.springframework.stereotype.Service;

import java.util.Date;
import java.util.List;
import java.util.UUID;

@Service
public class PaiementService {

    private final PaiementRepository paiementRepository;
    private final ContratLocationRepository contratRepository;
    private final EmailService emailService;
    private final QuittancePdfService quittancePdfService;
    private final NotificationService notificationService;

    public PaiementService(PaiementRepository paiementRepository,
                           ContratLocationRepository contratRepository,
                           EmailService emailService,
                           QuittancePdfService quittancePdfService,
                           NotificationService notificationService) {
        this.paiementRepository = paiementRepository;
        this.contratRepository = contratRepository;
        this.emailService = emailService;
        this.quittancePdfService = quittancePdfService;
        this.notificationService = notificationService;
    }

    public Paiement enregistrer(Long idContrat, Paiement paiement) {
        ContratLocation contrat = contratRepository.findById(idContrat)
                .orElseThrow(() -> new RuntimeException("Contrat introuvable"));

        if (paiement.getMontant() == null || paiement.getMontant() <= 0) {
            throw new RuntimeException("Le montant du paiement doit être supérieur à zéro");
        }

        String periodeKey = periodeKey(paiement);
        if (periodeKey == null) {
            throw new RuntimeException("La période du paiement est obligatoire");
        }

        double alreadyReserved = paiementRepository.findByContratIdContrat(idContrat).stream()
                .filter(p -> !"ANNULE".equalsIgnoreCase(p.getStatut()))
                .filter(p -> periodeKey(p) != null && periodeKey(p).equals(periodeKey))
                .mapToDouble(Paiement::getMontant)
                .sum();

        double montantMensuel = contrat.getMontantLoyer() == null ? 0 : contrat.getMontantLoyer();
        double reste = montantMensuel - alreadyReserved;

        if (reste <= 0.009) {
            throw new RuntimeException("Le loyer de cette période est déjà payé en totalité");
        }

        if (paiement.getMontant() > reste + 0.009) {
            throw new RuntimeException("Le montant dépasse le reste à payer pour cette période (" + formatMontant(reste) + " Ar)");
        }

        paiement.setContrat(contrat);
        paiement.setStatut(normaliserStatut(paiement.getStatut()));
        paiement.setDateCreation(new Date());

        // Génération simple de quittance
        paiement.setNumeroQuittance("Q-" + UUID.randomUUID().toString().substring(0, 8).toUpperCase());
        paiement.setDateEmissionQuittance(new Date());

        Paiement enregistre = paiementRepository.save(paiement);
        if ("VALIDE".equalsIgnoreCase(enregistre.getStatut())) {
            envoyerConfirmation(enregistre);
        } else if ("EN_ATTENTE".equalsIgnoreCase(enregistre.getStatut())) {
            notificationService.envoyerAuxAdministrateurs(
                "Nouvelle déclaration de paiement",
                "Un locataire a déclaré un paiement de " + formatMontant(enregistre.getMontant()) + " Ar.",
                "PAIEMENT"
            );
        }
        return enregistre;
    }

    public List<Paiement> lister() {
        return paiementRepository.findAll();
    }

    public List<Paiement> listerParContrat(Long idContrat) {
        return paiementRepository.findByContratIdContrat(idContrat);
    }

    public Paiement trouverParId(Long id) {
        return paiementRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Paiement introuvable"));
    }

    public Double calculerSolde(Long idContrat) {
        ContratLocation contrat = contratRepository.findById(idContrat)
                .orElseThrow(() -> new RuntimeException("Contrat introuvable"));

        List<Paiement> paiements = paiementRepository.findByContratIdContrat(idContrat);

        double totalPaye = paiements.stream()
                .filter(p -> "VALIDE".equalsIgnoreCase(p.getStatut()))
                .mapToDouble(Paiement::getMontant)
                .sum();

        // Solde simplifié : loyer mensuel - total payé (à affiner selon périodes)
        return contrat.getMontantLoyer() - totalPaye;
    }

    public Paiement annuler(Long id) {
        Paiement paiement = trouverParId(id);
        paiement.setStatut("ANNULE");
        return paiementRepository.save(paiement);
    }

    public Paiement valider(Long id) {
        Paiement paiement = trouverParId(id);
        paiement.setStatut("VALIDE");
        Paiement valide = paiementRepository.save(paiement);
        envoyerConfirmation(valide);
        return valide;
    }

    private String periodeKey(Paiement paiement) {
        if (paiement == null) return null;

        String periode = paiement.getPeriode();
        if (periode != null) {
            String normalized = java.text.Normalizer.normalize(periode.trim().toLowerCase(java.util.Locale.FRENCH), java.text.Normalizer.Form.NFD)
                    .replaceAll("\\p{M}", "")
                    .replaceAll("\\s+", " ");

            java.util.regex.Matcher monthYear = java.util.regex.Pattern
                    .compile("(janvier|fevrier|mars|avril|mai|juin|juillet|aout|septembre|octobre|novembre|decembre)\\s+(\\d{4})")
                    .matcher(normalized);
            if (monthYear.find()) {
                java.util.Map<String, Integer> months = new java.util.HashMap<>();
                months.put("janvier", 1); months.put("fevrier", 2); months.put("mars", 3);
                months.put("avril", 4); months.put("mai", 5); months.put("juin", 6);
                months.put("juillet", 7); months.put("aout", 8); months.put("septembre", 9);
                months.put("octobre", 10); months.put("novembre", 11); months.put("decembre", 12);
                return monthYear.group(2) + "-" + String.format(java.util.Locale.ROOT, "%02d", months.get(monthYear.group(1)));
            }

            java.util.regex.Matcher iso = java.util.regex.Pattern.compile("(\\d{4})[-/]([0-9]{1,2})").matcher(normalized);
            if (iso.find()) {
                return iso.group(1) + "-" + String.format(java.util.Locale.ROOT, "%02d", Integer.parseInt(iso.group(2)));
            }
        }

        if (paiement.getDatePaiement() != null) {
            java.util.Calendar calendar = java.util.Calendar.getInstance();
            calendar.setTime(paiement.getDatePaiement());
            return calendar.get(java.util.Calendar.YEAR) + "-" + String.format(java.util.Locale.ROOT, "%02d", calendar.get(java.util.Calendar.MONTH) + 1);
        }

        return null;
    }

    private String normaliserStatut(String statut) {
        if (statut == null || statut.trim().isEmpty()) return "VALIDE";
        String value = statut.trim().toUpperCase(java.util.Locale.FRENCH);
        return "EN_ATTENTE".equals(value) ? "EN_ATTENTE" : "VALIDE";
    }

    private String formatMontant(double montant) {
        return java.text.NumberFormat.getNumberInstance(java.util.Locale.FRANCE).format(Math.round(montant * 100.0) / 100.0);
    }

    private void envoyerConfirmation(Paiement paiement) {
        try {
            if (paiement == null || paiement.getContrat() == null
                    || paiement.getContrat().getLocataire() == null
                    || paiement.getContrat().getLocataire().getUtilisateur() == null) {
                return;
            }

            com.gestionloyer.model.Utilisateur utilisateur = paiement.getContrat().getLocataire().getUtilisateur();
            if (utilisateur.getEmail() == null || utilisateur.getEmail().isBlank()) {
                return;
            }

            byte[] pdf = quittancePdfService.generer(paiement);
            emailService.sendPaymentConfirmationEmail(
                    utilisateur.getEmail(),
                    utilisateur.getPrenom(),
                    utilisateur.getNom(),
                    paiement.getNumeroQuittance(),
                    pdf
            );
            notificationService.notifyPaymentConfirmation(utilisateur, paiement);
        } catch (Exception exception) {
            System.err.println("E-mail/quittance non envoyé pour le paiement "
                    + paiement.getIdPaiement() + " : " + exception.getMessage());
        }
    }
}