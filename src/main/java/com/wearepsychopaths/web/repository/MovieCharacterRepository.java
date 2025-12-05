package com.wearepsychopaths.web.repository;
import com.wearepsychopaths.web.domain.MovieCharacter;
import org.springframework.data.jpa.repository.JpaRepository;
public interface MovieCharacterRepository extends JpaRepository<MovieCharacter, Long> {
}
