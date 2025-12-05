package com.wearepsychopaths.web.repository;

import com.wearepsychopaths.web.domain.Bookmark;
import com.wearepsychopaths.web.domain.Diary;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.Optional;

public interface BookmarkRepository extends JpaRepository<Bookmark, Long> {
    Optional<Bookmark> findByDiaryAndGuestId(Diary diary, String guestId);
    boolean existsByDiaryAndGuestId(Diary diary, String guestId);
}
