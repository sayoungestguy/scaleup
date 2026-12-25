package com.teamsixnus.scaleup.service;

import com.teamsixnus.scaleup.security.AuthoritiesConstants;
import com.teamsixnus.scaleup.security.SecurityUtils;
import com.teamsixnus.scaleup.service.dto.UserProfileDTO;
import java.util.Objects;
import java.util.stream.Stream;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;

/**
 * Decides whether the signed-in user may act on a record that belongs to a user profile.
 * <p>
 * A profile always has the same id as its user (see {@link com.teamsixnus.scaleup.domain.UserProfile#setUser}).
 * Always pass owners read from the database, never owners sent by the client.
 */
@Service
public class OwnershipService {

    private final UserService userService;

    public OwnershipService(UserService userService) {
        this.userService = userService;
    }

    public boolean isAdmin() {
        return SecurityUtils.hasCurrentUserThisAuthority(AuthoritiesConstants.ADMIN);
    }

    public boolean isCurrentUser(UserProfileDTO profile) {
        return profile != null && isCurrentUser(profile.getId());
    }

    public boolean isCurrentUser(Long userId) {
        return userId != null && Objects.equals(userId, currentUserId());
    }

    /**
     * Refuses the request unless the current user is an administrator or one of the given owners.
     */
    public void requireAnyOwnerOrAdmin(UserProfileDTO... owners) {
        if (!isAdmin() && Stream.of(owners).noneMatch(this::isCurrentUser)) {
            throw denied();
        }
    }

    public void requireUserOrAdmin(Long userId) {
        if (!isAdmin() && !isCurrentUser(userId)) {
            throw denied();
        }
    }

    /**
     * For shared records that have no owner profile, only the login of whoever created them.
     */
    public void requireCreatorOrAdmin(String createdBy) {
        if (!isAdmin() && !SecurityUtils.getCurrentUserLogin().filter(login -> login.equals(createdBy)).isPresent()) {
            throw denied();
        }
    }

    /**
     * Works out the owner of a new record: the current user, unless an administrator says otherwise.
     */
    public UserProfileDTO ownerForNewRecord(UserProfileDTO requested) {
        if (isAdmin()) {
            return requested;
        }
        if (requested != null && !isCurrentUser(requested)) {
            throw denied();
        }
        UserProfileDTO owner = new UserProfileDTO();
        owner.setId(currentUserId());
        return owner;
    }

    public AccessDeniedException denied() {
        return new AccessDeniedException("You can only do this with your own records");
    }

    private Long currentUserId() {
        return SecurityUtils.getCurrentUserLogin().map(login -> userService.getUserByLogin(login).getId()).orElseThrow(this::denied);
    }
}
