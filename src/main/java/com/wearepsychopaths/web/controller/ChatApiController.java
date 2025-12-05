package com.wearepsychopaths.web.controller;

import com.wearepsychopaths.web.domain.ChatLog;
import com.wearepsychopaths.web.repository.ChatLogRepository;
import com.wearepsychopaths.web.service.ClaudeService;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/chat")
@RequiredArgsConstructor
public class ChatApiController {

    private final ChatLogRepository chatLogRepository;
    private final ClaudeService claudeService;

    @PostMapping("/talk")
    public ChatResponse talk(@RequestBody ChatRequest request) {
        String aiReply = claudeService.getConsolation(request.getMessage());
        
        ChatLog log = ChatLog.builder()
                .userMessage(request.getMessage())
                .botResponse(aiReply)
                .build();
        chatLogRepository.save(log);
        
        return new ChatResponse(aiReply);
    }
}
