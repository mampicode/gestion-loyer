package com.gestionloyer.service;

import com.gestionloyer.model.Paiement;
import com.lowagie.text.Document;
import com.lowagie.text.Element;
import com.lowagie.text.Font;
import com.lowagie.text.Image;
import com.lowagie.text.PageSize;
import com.lowagie.text.Paragraph;
import com.lowagie.text.Rectangle;
import com.lowagie.text.pdf.PdfContentByte;
import com.lowagie.text.pdf.PdfPCell;
import com.lowagie.text.pdf.PdfPTable;
import com.lowagie.text.pdf.PdfWriter;
import org.springframework.core.io.ClassPathResource;
import org.springframework.stereotype.Service;

import java.io.ByteArrayOutputStream;
import java.text.DecimalFormat;
import java.text.DecimalFormatSymbols;
import java.text.SimpleDateFormat;
import java.util.Locale;

@Service
public class QuittancePdfService {

    public byte[] generer(Paiement paiement) {
        try {
            Document document = new Document(PageSize.A4, 45, 45, 42, 42);
            ByteArrayOutputStream output = new ByteArrayOutputStream();
            PdfWriter writer = PdfWriter.getInstance(document, output);
            document.open();

            PdfContentByte canvas = writer.getDirectContentUnder();
            canvas.saveState();
            canvas.setLineWidth(1);
            canvas.rectangle(30, 30, PageSize.A4.getWidth() - 60, PageSize.A4.getHeight() - 60);
            canvas.stroke();
            canvas.restoreState();

            try {
                ClassPathResource logoResource = new ClassPathResource("logo-akany-flm.png");
                if (logoResource.exists()) {
                    Image logo = Image.getInstance(logoResource.getContentAsByteArray());
                    logo.scaleToFit(48, 48);
                    logo.setAlignment(Element.ALIGN_CENTER);
                    logo.setSpacingAfter(6);
                    document.add(logo);
                }
            } catch (Exception ignored) {
                // Le PDF reste utilisable si le logo est indisponible.
            }

            Font titleFont = new Font(Font.HELVETICA, 20, Font.BOLD, java.awt.Color.DARK_GRAY);
            Paragraph title = new Paragraph("Akany FLM", titleFont);
            title.setAlignment(Element.ALIGN_CENTER);
            title.setSpacingAfter(8);
            document.add(title);

            Font quittanceFont = new Font(Font.HELVETICA, 23, Font.BOLD, java.awt.Color.BLACK);
            Paragraph quittance = new Paragraph("Rosia ny hofan-trano", quittanceFont);
            quittance.setAlignment(Element.ALIGN_CENTER);
            quittance.setSpacingAfter(8);
            document.add(quittance);

            Font periodFont = new Font(Font.HELVETICA, 14, Font.BOLD, java.awt.Color.BLACK);
            Paragraph period = new Paragraph(moisMalagasy(paiement.getPeriode()), periodFont);
            period.setAlignment(Element.ALIGN_CENTER);
            period.setSpacingAfter(18);
            document.add(period);

            PdfPTable table = new PdfPTable(1);
            table.setWidthPercentage(86);
            table.getDefaultCell().setBorder(Rectangle.NO_BORDER);

            DecimalFormatSymbols symbols = new DecimalFormatSymbols(Locale.FRENCH);
            symbols.setGroupingSeparator(' ');
            DecimalFormat moneyFormat = new DecimalFormat("#,##0", symbols);
            SimpleDateFormat dateFormat = new SimpleDateFormat("dd/MM/yyyy", Locale.FRENCH);

            String montant = moneyFormat.format(paiement.getMontant() == null ? 0 : paiement.getMontant()) + " Ar";
            String datePaiement = paiement.getDatePaiement() == null ? "—" : dateFormat.format(paiement.getDatePaiement());
            String nom = "Tompon-trano";
            if (paiement.getContrat() != null && paiement.getContrat().getLocataire() != null
                    && paiement.getContrat().getLocataire().getUtilisateur() != null) {
                String prenom = paiement.getContrat().getLocataire().getUtilisateur().getPrenom();
                String nomUtilisateur = paiement.getContrat().getLocataire().getUtilisateur().getNom();
                nom = ((prenom == null ? "" : prenom) + " " + (nomUtilisateur == null ? "" : nomUtilisateur)).trim();
            }
            String mode = "MOBILE_MONEY".equalsIgnoreCase(paiement.getModePaiement()) ? "Mobile Money" : "Naloa mivantana";

            PdfPCell content = new PdfPCell();
            content.setBorder(Rectangle.BOX);
            content.setPadding(20);
            content.setLeading(16, 0);

            content.addElement(nouvelleLigne("Tompon-trano: " + nom));
            content.addElement(nouvelleLigne("Laharana: " + (paiement.getNumeroQuittance() == null ? "—" : paiement.getNumeroQuittance())));
            content.addElement(nouvelleLigne("Vola naloa: " + montant));
            content.addElement(nouvelleLigne("Ny daty: " + datePaiement));
            content.addElement(nouvelleLigne("Fomba fandoavana: " + mode));
            content.addElement(nouvelleLigne("Antony: Hofan-trano an'ny volana " + moisMalagasy(paiement.getPeriode())));
            content.addElement(nouvelleLigne("Fanovana: " + (paiement.getReference() == null ? "—" : paiement.getReference())));

            table.addCell(content);
            document.add(table);

            Paragraph notice = new Paragraph("Azo ekena fa efa voaray sy voamarina ny fandoavana eto ambony.\n"
                    + "Ity roisia ity dia porofon'ny fandoavam-bola ho an'ny tompon-trano.");
            notice.setAlignment(Element.ALIGN_LEFT);
            notice.setLeading(16, 0);
            notice.setSpacingBefore(24);
            notice.setSpacingAfter(42);
            document.add(notice);

            PdfPTable signatureTable = new PdfPTable(2);
            signatureTable.setWidthPercentage(86);
            signatureTable.setSpacingBefore(20);
            signatureTable.getDefaultCell().setBorder(Rectangle.NO_BORDER);

            PdfPCell left = new PdfPCell(new Paragraph("Natao tamin'ny " + dateFormat.format(new java.util.Date())));
            left.setBorder(Rectangle.NO_BORDER);
            left.setHorizontalAlignment(Element.ALIGN_LEFT);
            signatureTable.addCell(left);

            PdfPCell right = new PdfPCell(new Paragraph("Akany FLM\nTeny fametahana"));
            right.setBorder(Rectangle.NO_BORDER);
            right.setHorizontalAlignment(Element.ALIGN_RIGHT);
            signatureTable.addCell(right);

            document.add(signatureTable);

            document.close();
            return output.toByteArray();
        } catch (Exception exception) {
            throw new RuntimeException("Tsy afaka namorona ny quittance PDF", exception);
        }
    }

    private Paragraph nouvelleLigne(String texte) {
        Font font = new Font(Font.HELVETICA, 12, Font.NORMAL, java.awt.Color.BLACK);
        Paragraph paragraph = new Paragraph(texte, font);
        paragraph.setSpacingAfter(8);
        return paragraph;
    }

    private String moisMalagasy(String periode) {
        if (periode == null) return "";
        String normalized = periode.toLowerCase(Locale.FRENCH).trim();
        normalized = normalized
                .replace("janvier", "Janoary")
                .replace("février", "Febroary")
                .replace("fevrier", "Febroary")
                .replace("mars", "Martsa")
                .replace("avril", "Aprily")
                .replace("mai", "Mey")
                .replace("juin", "Jona")
                .replace("juillet", "Jolay")
                .replace("août", "Aogositra")
                .replace("aout", "Aogositra")
                .replace("septembre", "Septambra")
                .replace("octobre", "Oktobra")
                .replace("novembre", "Novambra")
                .replace("décembre", "Desambra")
                .replace("decembre", "Desambra");
        if (normalized.isEmpty()) return "";
        return normalized.substring(0, 1).toUpperCase(Locale.FRENCH) + normalized.substring(1);
    }
}
