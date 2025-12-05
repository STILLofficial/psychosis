package com.wearepsychopaths.web.repository;
import com.wearepsychopaths.web.domain.MovieInfo;
import org.springframework.data.jpa.repository.JpaRepository;

public interface MovieInfoRepository extends JpaRepository<MovieInfo, Long> {
}
