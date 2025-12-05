package com.wearepsychopaths.web.service;

import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;
import java.util.List;
import java.util.Map;
import java.util.HashMap;

@Service
@RequiredArgsConstructor
public class ClaudeService {

    @Value("${anthropic.api.key}")
    private String apiKey;

    private final RestClient restClient = RestClient.builder()
            .baseUrl("https://api.anthropic.com/v1/messages")
            .build();

    public String getConsolation(String userContent) {
        if (apiKey == null || apiKey.isEmpty()) return "AI 연결 설정을 확인해주세요.";

        String systemInstruction = """
            당신은 따뜻한 심리 상담 AI입니다.
            공감과 위로를 최우선으로 하고, 내담자의 말을 경청하는 태도로 짧고 다정하게 답변하세요.
            """;

        Map<String, Object> requestBody = new HashMap<>();
        requestBody.put("model", "claude-3-opus-20240229");
        requestBody.put("max_tokens", 300);
        requestBody.put("messages", List.of(
                Map.of("role", "user", "content", systemInstruction + "\n\n" + userContent)
        ));

        try {
            Map response = restClient.post()
                    .header("x-api-key", apiKey)
                    .header("anthropic-version", "2023-06-01")
                    .contentType(MediaType.APPLICATION_JSON)
                    .body(requestBody)
                    .retrieve()
                    .body(Map.class);
            
            List<Map<String, Object>> contentList = (List<Map<String, Object>>) response.get("content");
            return (String) contentList.get(0).get("text");
        } catch (Exception e) {
            e.printStackTrace();
            return "잠시 연결이 원활하지 않습니다. 다시 시도해주세요.";
        }
    }
}
