package com.gestionloyer.service;

import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;
import tools.jackson.databind.node.ArrayNode;
import tools.jackson.databind.node.ObjectNode;
import com.gestionloyer.dto.ChatMessage;
import com.gestionloyer.dto.ChatRequest;
import com.gestionloyer.dto.ChatResponse;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;
import java.util.List;

@Service
public class DeepSeekChatService {

    private final ObjectMapper objectMapper;

    @Value("${deepseek.api-key:}")
    private String apiKey;

    @Value("${deepseek.api-url:https://api.deepseek.com/chat/completions}")
    private String apiUrl;

    @Value("${deepseek.model:deepseek-chat}")
    private String model;

    @Value("${deepseek.timeout-seconds:30}")
    private int timeoutSeconds;

    public DeepSeekChatService(ObjectMapper objectMapper) {
        this.objectMapper = objectMapper;
    }

    public ChatResponse chat(ChatRequest request) {
        if (apiKey == null || apiKey.trim().isEmpty()) {
            throw new RuntimeException("La clé DeepSeek n'est pas configurée sur le serveur");
        }
        if (request.getMessage() == null || request.getMessage().trim().isEmpty()) {
            throw new RuntimeException("Le message est obligatoire");
        }

        try {
            ObjectNode payload = objectMapper.createObjectNode();
            payload.put("model", model);

            ArrayNode messages = payload.putArray("messages");
            ObjectNode system = messages.addObject();
            system.put("role", "system");
            system.put("content", "Tu es l’assistant officiel de l’application de gestion locative Akany FLM. "
                    + "Réponds en français, de manière courte, claire et utile. "
                    + "Ne demande jamais une clé API, mot de passe ou donnée bancaire. "
                    + "Explique les loyers, paiements, contrats et réclamations sans inventer de données. "
                    + "Si une information n’est pas disponible dans l’application, dis-le clairement.");

            if (request.getHistory() != null) {
                int start = Math.max(0, request.getHistory().size() - 10);
                List<ChatMessage> recent = request.getHistory().subList(start, request.getHistory().size());
                for (ChatMessage message : recent) {
                    if (message == null || message.getContent() == null) continue;
                    String role = "assistant".equalsIgnoreCase(message.getRole()) ? "assistant" : "user";
                    ObjectNode historyMessage = messages.addObject();
                    historyMessage.put("role", role);
                    historyMessage.put("content", message.getContent());
                }
            }

            ObjectNode userMessage = messages.addObject();
            userMessage.put("role", "user");
            userMessage.put("content", request.getMessage().trim());

            payload.put("temperature", 0.3);
            payload.put("max_tokens", 600);

            HttpClient client = HttpClient.newBuilder()
                    .connectTimeout(Duration.ofSeconds(timeoutSeconds))
                    .build();

            HttpRequest httpRequest = HttpRequest.newBuilder()
                    .uri(URI.create(apiUrl))
                    .timeout(Duration.ofSeconds(timeoutSeconds))
                    .header("Authorization", "Bearer " + apiKey.trim())
                    .header("Content-Type", "application/json")
                    .POST(HttpRequest.BodyPublishers.ofString(objectMapper.writeValueAsString(payload)))
                    .build();

            HttpResponse<String> response = client.send(httpRequest, HttpResponse.BodyHandlers.ofString());
            JsonNode root = objectMapper.readTree(response.body());

            if (response.statusCode() < 200 || response.statusCode() >= 300) {
                String apiError = root.path("error").path("message").asText("Réponse rejetée par DeepSeek");
                throw new RuntimeException(apiError);
            }

            String answer = root.path("choices").path(0).path("message").path("content").asText("");
            if (answer.isBlank()) {
                throw new RuntimeException("DeepSeek n'a retourné aucune réponse");
            }

            return new ChatResponse(answer.trim());
        } catch (RuntimeException exception) {
            throw exception;
        } catch (Exception exception) {
            throw new RuntimeException("Impossible de contacter DeepSeek: " + exception.getMessage());
        }
    }
}
