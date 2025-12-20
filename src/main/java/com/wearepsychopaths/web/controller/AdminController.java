package com.wearepsychopaths.web.controller;

import com.wearepsychopaths.web.domain.*;
import com.wearepsychopaths.web.repository.*;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Controller;
import org.springframework.ui.Model;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;
import java.io.IOException;
import java.util.Base64;
import java.util.List;
import java.time.LocalDate;

@Controller
@RequestMapping("/admin")
@RequiredArgsConstructor
public class AdminController {

    private final DiaryRepository diaryRepository;
    private final ArchiveRepository archiveRepository;
    private final MovieInfoRepository movieInfoRepository;
    private final MovieCharacterRepository movieCharacterRepository;
    private final ChatLogRepository chatLogRepository;

    @GetMapping("/dashboard")
    public String dashboard(Model model) {
        model.addAttribute("diaries", diaryRepository.findAll());
        model.addAttribute("timelines", archiveRepository.findByArchiveTypeOrderByDateAsc(Archive.ArchiveType.TIMELINE));
        model.addAttribute("galleries", archiveRepository.findByArchiveTypeOrderByDateDesc(Archive.ArchiveType.GALLERY));
        model.addAttribute("videos", archiveRepository.findByArchiveTypeOrderByDateDesc(Archive.ArchiveType.VIDEO));
        
        List<MovieInfo> infos = movieInfoRepository.findAll();
        model.addAttribute("movieInfo", infos.isEmpty() ? new MovieInfo() : infos.get(0));
        model.addAttribute("characters", movieCharacterRepository.findAll());
        
        model.addAttribute("chatLogs", chatLogRepository.findTop50ByOrderByCreatedAtDesc());
        model.addAttribute("chatCount", chatLogRepository.count());
        
        return "admin/dashboard";
    }

    @PostMapping("/archive/save")
    public String saveArchive(@RequestParam String type,
                              @RequestParam(required = false) String title,
                              @RequestParam(required = false) String content,
                              @RequestParam(required = false) String url,
                              @RequestParam(required = false) MultipartFile file,
                              @RequestParam(required = false) String imageBase64,
                              @RequestParam(required = false) String person,
                              @RequestParam(required = false) String date) throws IOException {
        
        String base64Image = null;
        
        if (imageBase64 != null && !imageBase64.isEmpty()) {
            base64Image = imageBase64;
        } else if (file != null && !file.isEmpty()) {
            base64Image = Base64.getEncoder().encodeToString(file.getBytes());
        }

        LocalDate parsedDate = LocalDate.now();
        try {
            if (date != null && !date.isEmpty()) {
                parsedDate = LocalDate.parse(date);
            } else if (type.equals("TIMELINE") && title != null && title.matches("\\d{4}")) {
                parsedDate = LocalDate.of(Integer.parseInt(title), 1, 1);
            }
        } catch (Exception e) {}

        Archive archive = Archive.builder()
                .archiveType(Archive.ArchiveType.valueOf(type))
                .title(title)
                .content(content)
                .videoUrl(url)
                .imageUrl(base64Image)
                .date(parsedDate)
                .person(person)
                .build();
        
        archiveRepository.save(archive);
        return "redirect:/admin/dashboard";
    }
    
    @PostMapping("/movie/info/save")
    public String saveMovieInfo(@RequestParam(required = false) MultipartFile file,
                                @RequestParam(required = false) String imageBase64,
                                @RequestParam String directorNote,
                                @RequestParam String logline) throws IOException {
        List<MovieInfo> infos = movieInfoRepository.findAll();
        MovieInfo info = infos.isEmpty() ? new MovieInfo() : infos.get(0);
        
        if (imageBase64 != null && !imageBase64.isEmpty()) {
            info.setPosterImage(imageBase64);
        } else if (file != null && !file.isEmpty()) {
            info.setPosterImage(Base64.getEncoder().encodeToString(file.getBytes()));
        }
        info.setDirectorNote(directorNote);
        info.setLogline(logline);
        movieInfoRepository.save(info);
        return "redirect:/admin/dashboard";
    }

    @PostMapping("/movie/character/save")
    public String saveCharacter(@RequestParam String name, @RequestParam String description) {
        movieCharacterRepository.save(MovieCharacter.builder().name(name).description(description).build());
        return "redirect:/admin/dashboard";
    }

    @PostMapping("/archive/delete/{id}")
    public String deleteArchive(@PathVariable Long id) {
        archiveRepository.deleteById(id);
        return "redirect:/admin/dashboard";
    }

    @PostMapping("/diary/delete/{id}")
    public String deleteDiary(@PathVariable Long id) {
        diaryRepository.deleteById(id);
        return "redirect:/admin/dashboard";
    }
    
    @PostMapping("/movie/character/delete/{id}")
    public String deleteCharacter(@PathVariable Long id) {
        movieCharacterRepository.deleteById(id);
        return "redirect:/admin/dashboard";
    }
}
