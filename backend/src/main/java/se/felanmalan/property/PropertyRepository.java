package se.felanmalan.property;

import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface PropertyRepository extends JpaRepository<Property, Long> {
    List<Property> findByOwnerIdOrderByIdDesc(Long ownerId);

    boolean existsByIdAndOwnerId(Long id, Long ownerId);

    Optional<Property> findByIdAndOwnerId(Long id, Long ownerId);
}
