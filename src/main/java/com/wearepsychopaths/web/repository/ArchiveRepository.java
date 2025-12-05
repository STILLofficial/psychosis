package com.wearepsychopaths.web.repository;

import com.wearepsychopaths.web.domain.Archive;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface ArchiveRepository extends JpaRepository<Archive, Long> {
    List<Archive> findByArchiveTypeOrderByDateDesc(Archive.ArchiveType archiveType);
    List<Archive> findByArchiveTypeOrderByDateAsc(Archive.ArchiveType archiveType);
}
