package com.wearepsychopaths.web.repository;

import com.wearepsychopaths.web.domain.Crew;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface CrewRepository extends JpaRepository<Crew, Long> {
    List<Crew> findAllByOrderByDisplayOrderAsc();
}
