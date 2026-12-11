    public void notifyPaymentConfirmation(Utilisateur utilisateur, com.gestionloyer.model.Paiement paiement) {
        if (utilisateur == null || utilisateur.getIdUtilisateur() == null || paiement == null) return;
        envoyer(
            utilisateur.getIdUtilisateur(),
            "Paiement confirmé",
            "Votre paiement de " + formatMontant(paiement.getMontant()) + " a été validé.",
            "PAIEMENT"
        );
    }

    private String formatMontant(Double montant) {
        if (montant == null) return "0 Ar";
        return java.text.NumberFormat.getNumberInstance(java.util.Locale.FRANCE).format(Math.round(montant * 100.0) / 100.0) + " Ar";
    }
