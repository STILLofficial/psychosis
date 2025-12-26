package com.wearepsychopaths.web.controller;

import com.wearepsychopaths.web.domain.*;
import com.wearepsychopaths.web.repository.*;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Controller;
import org.springframework.ui.Model;
import org.springframework.web.bind.annotation.GetMapping;
import java.util.List;

@Controller
@RequiredArgsConstructor
public class MainController {

    private final ArchiveRepository archiveRepository;
    private final MovieInfoRepository movieInfoRepository;
    private final MovieCharacterRepository movieCharacterRepository;
    private final CrewRepository crewRepository;

    @GetMapping("/")
    public String index() { return "index"; }

    @GetMapping("/movie")
    public String movie(Model model) {
        List<MovieInfo> infoList = movieInfoRepository.findAll();
        if (!infoList.isEmpty()) {
            model.addAttribute("info", infoList.get(0));
        } else {
            model.addAttribute("info", new MovieInfo(null, null, "등록된 감독의 말이 없습니다.", "등록된 정보가 없습니다."));
        }
        model.addAttribute("characters", movieCharacterRepository.findAll());
        return "movie/intro";
    }

    @GetMapping("/recovery")
    public String recovery() { return "info/recovery"; }

    @GetMapping("/archive")
    public String archive(Model model) {
        model.addAttribute("timelines", archiveRepository.findByArchiveTypeOrderByDateAsc(Archive.ArchiveType.TIMELINE));
        model.addAttribute("galleries", archiveRepository.findByArchiveTypeOrderByDateAsc(Archive.ArchiveType.GALLERY));
        model.addAttribute("videos", archiveRepository.findByArchiveTypeOrderByDateDesc(Archive.ArchiveType.VIDEO));
        return "archive/main";
    }

    @GetMapping("/crew")
    public String crew(Model model) {
        model.addAttribute("crews", crewRepository.findAllByOrderByDisplayOrderAsc());
        return "crew";
    }
    
    @GetMapping("/login")
    public String login() { return "login"; }
}
