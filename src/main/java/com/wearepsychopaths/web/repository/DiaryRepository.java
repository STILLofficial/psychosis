package com.wearepsychopaths.web.repository;

import com.wearepsychopaths.web.domain.Diary;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface DiaryRepository extends JpaRepository<Diary, Long> {
    List<Diary> findAllByOrderByCreatedAtDesc();
    List<Diary> findAllByIsPublicTrueOrderByCreatedAtDesc();
}
