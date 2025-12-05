package com.wearepsychopaths.web.controller;

import com.wearepsychopaths.web.domain.Bookmark;
import com.wearepsychopaths.web.domain.Comment;
import com.wearepsychopaths.web.domain.Diary;
import com.wearepsychopaths.web.repository.BookmarkRepository;
import com.wearepsychopaths.web.repository.CommentRepository;
import com.wearepsychopaths.web.repository.DiaryRepository;
import com.wearepsychopaths.web.service.ClaudeService;
import jakarta.servlet.http.Cookie;
import jakarta.servlet.http.HttpServletResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Controller;
import org.springframework.ui.Model;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.util.Base64;
import java.util.UUID;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

@Controller
@RequestMapping("/your-diary")
@RequiredArgsConstructor
public class DiaryController {

    private final DiaryRepository diaryRepository;
    private final CommentRepository commentRepository;
    private final BookmarkRepository bookmarkRepository;
    private final ClaudeService claudeService;

    @GetMapping
    public String list(Model model) {
        model.addAttribute("diaries", diaryRepository.findAllByOrderByCreatedAtDesc());
        return "diary/community";
    }

    @GetMapping("/{id}")
    public String view(@PathVariable Long id, Model model, 
                        @CookieValue(value = "guest_id", required = false) String guestId,
                        HttpServletResponse response) {
        
        Diary diary = diaryRepository.findById(id).orElse(null);
        if (diary == null) {
            return "redirect:/your-diary";
        }

        if (guestId == null) {
            guestId = UUID.randomUUID().toString();
            Cookie cookie = new Cookie("guest_id", guestId);
            cookie.setPath("/");
            cookie.setMaxAge(60 * 60 * 24 * 365);
            response.addCookie(cookie);
        }

        boolean isBookmarked = bookmarkRepository.existsByDiaryAndGuestId(diary, guestId);

        model.addAttribute("diary", diary);
        model.addAttribute("isBookmarked", isBookmarked);
        return "diary/view";
    }

    @GetMapping("/write")
    public String writeForm() {
        return "diary/write";
    }

    @PostMapping("/save")
    public String save(@RequestParam String content,
                       @RequestParam(required = false, defaultValue = "익명") String nickname,
                       @RequestParam(required = false) String category,
                       @RequestParam(required = false) String password,
                       @RequestParam(required = false) MultipartFile imageFile,
                       @RequestParam(required = false) String youtubeLink) throws IOException {
        
        String aiReply = claudeService.getConsolation(content);
        
        String base64Image = null;
        if (imageFile != null && !imageFile.isEmpty()) {
            base64Image = Base64.getEncoder().encodeToString(imageFile.getBytes());
        }

        String embedUrl = null;
        if (youtubeLink != null && !youtubeLink.isEmpty()) {
            embedUrl = convertToEmbedUrl(youtubeLink);
        }

        Diary diary = Diary.builder()
                .content(content)
                .nickname(nickname)
                .category(category)
                .password(password)
                .isPublic(true)
                .aiComment(aiReply)
                .image(base64Image)
                .youtubeUrl(embedUrl)
                .build();
        
        diaryRepository.save(diary);
        return "redirect:/your-diary";
    }

    @PostMapping("/{id}/delete")
    public String delete(@PathVariable Long id, @RequestParam String password) {
        Diary diary = diaryRepository.findById(id).orElse(null);
        if (diary != null && diary.getPassword() != null && diary.getPassword().equals(password)) {
            diaryRepository.delete(diary);
        }
        return "redirect:/your-diary";
    }

    @PostMapping("/{id}/comment")
    public String addComment(@PathVariable Long id,
                             @RequestParam String content,
                             @RequestParam(required = false, defaultValue = "익명") String nickname,
                             @RequestParam(required = false) Long parentId) {
        Diary diary = diaryRepository.findById(id).orElseThrow();
        Comment parent = null;
        if (parentId != null) {
            parent = commentRepository.findById(parentId).orElse(null);
        }

        Comment comment = Comment.builder()
                .diary(diary)
                .content(content)
                .nickname(nickname)
                .parent(parent)
                .build();
        
        commentRepository.save(comment);
        return "redirect:/your-diary/" + id;
    }

    @PostMapping("/{id}/like")
    @ResponseBody
    public int like(@PathVariable Long id) {
        Diary diary = diaryRepository.findById(id).orElseThrow();
        diary.setLikeCount(diary.getLikeCount() + 1);
        diaryRepository.save(diary);
        return diary.getLikeCount();
    }

    @PostMapping("/{id}/bookmark")
    @ResponseBody
    public boolean toggleBookmark(@PathVariable Long id, 
                                  @CookieValue(value = "guest_id", required = false) String guestId,
                                  HttpServletResponse response) {
        
        if (guestId == null) {
            guestId = UUID.randomUUID().toString();
            Cookie cookie = new Cookie("guest_id", guestId);
            cookie.setPath("/");
            cookie.setMaxAge(60 * 60 * 24 * 365);
            response.addCookie(cookie);
        }

        Diary diary = diaryRepository.findById(id).orElseThrow();
        var bookmarkOpt = bookmarkRepository.findByDiaryAndGuestId(diary, guestId);

        if (bookmarkOpt.isPresent()) {
            bookmarkRepository.delete(bookmarkOpt.get());
            return false; 
        } else {
            Bookmark bookmark = Bookmark.builder().diary(diary).guestId(guestId).build();
            bookmarkRepository.save(bookmark);
            return true; 
        }
    }

    private String convertToEmbedUrl(String url) {
        String pattern = "(?<=watch\\?v=|/videos/|embed\\/|youtu.be\\/|\\/v\\/|\\/e\\/|watch\\?v%3D|watch\\?feature=player_embedded&v=|%2Fvideos%2F|embed%\\u200C\\u200B2F|youtu.be%2F|%2Fv%2F)[^#\\&\\?\\n]*";
        Pattern compiledPattern = Pattern.compile(pattern);
        Matcher matcher = compiledPattern.matcher(url);
        if (matcher.find()) {
            return "https://www.youtube.com/embed/" + matcher.group();
        }
        return null;
    }
}
