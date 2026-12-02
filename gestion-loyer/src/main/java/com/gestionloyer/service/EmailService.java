package com.gestionloyer.service;

import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.stereotype.Service;

@Service
public class EmailService {

    private final JavaMailSender mailSender;

    public EmailService(JavaMailSender mailSender) {
        this.mailSender = mailSender;
    }

    public void sendOtpEmail(String to, String code) {
        SimpleMailMessage message = new SimpleMailMessage();
        message.setTo(to);
        message.setSubject("Code de réinitialisation - Gestion Loyer");
        message.setText("Votre code de réinitialisation est : " + code + "\n\nCe code expire dans 10 minutes.");
        mailSender.send(message);
    }

    public void sendLocataireAccessEmail(String to, String nom, String prenom, String motDePasse) {
        SimpleMailMessage message = new SimpleMailMessage();
        message.setTo(to);
        message.setSubject("Vos identifiants - Gestion Loyer");
        message.setText("Bonjour " + prenom + " " + nom + ",\n\n"
                + "Votre compte locataire a été créé.\n"
                + "Adresse e-mail : " + to + "\n"
                + "Mot de passe temporaire : " + motDePasse + "\n\n"
                + "Veuillez vous connecter et choisir un nouveau mot de passe lors de votre première connexion.\n\n"
                + "Akany FLM");
        mailSender.send(message);
    }
}