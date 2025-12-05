package com.wearepsychopaths.web.repository;

import com.wearepsychopaths.web.domain.Timeline;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface TimelineRepository extends JpaRepository<Timeline, Long> {
    List<Timeline> findAllByPersonOrderByYearAsc(Timeline.PersonType person);
}
