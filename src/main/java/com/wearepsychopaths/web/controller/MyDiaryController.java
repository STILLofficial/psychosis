package com.wearepsychopaths.web.controller;

import com.wearepsychopaths.web.domain.Archive;
import com.wearepsychopaths.web.repository.ArchiveRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Controller;
import org.springframework.ui.Model;
import org.springframework.web.bind.annotation.GetMapping;

import java.util.List;

@Controller
@RequiredArgsConstructor
public class MyDiaryController {

    private final ArchiveRepository archiveRepository;

    @GetMapping("/my-diary")
    public String myDiary(Model model) {
        List<Archive> timelines = archiveRepository.findByArchiveTypeOrderByDateAsc(Archive.ArchiveType.TIMELINE);
        model.addAttribute("timelines", timelines);
        return "info/my-diary";
    }
}
