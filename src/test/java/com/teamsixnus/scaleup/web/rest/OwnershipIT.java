package com.teamsixnus.scaleup.web.rest;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.user;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.teamsixnus.scaleup.IntegrationTest;
import com.teamsixnus.scaleup.domain.*;
import com.teamsixnus.scaleup.security.AuthoritiesConstants;
import jakarta.persistence.EntityManager;
import java.time.Instant;
import java.util.HashMap;
import java.util.Map;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;
import org.springframework.transaction.annotation.Transactional;

/**
 * Proves that people can only change their own records and read their own messages.
 * Owner organises the activity, sends the message and owns the skill. Guest is invited and receives the message.
 * Stranger has no link to any of the records.
 */
@IntegrationTest
@AutoConfigureMockMvc
@Transactional
class OwnershipIT {

    @Autowired
    private MockMvc mvc;

    @Autowired
    private ObjectMapper om;

    @Autowired
    private EntityManager em;

    private UserProfile owner;
    private UserProfile guest;
    private UserProfile stranger;
    private UserProfile admin;
    private Activity activity;
    private ActivityInvite invite;
    private Message message;
    private UserSkill userSkill;
    private CodeTables pending;
    private CodeTables accepted;

    @BeforeEach
    void setUp() {
        owner = profile();
        guest = profile();
        stranger = profile();
        admin = profile();
        pending = new CodeTables().category("invite_status").codeKey("pending").codeValue("Pending");
        accepted = new CodeTables().category("invite_status").codeKey("accepted").codeValue("Accepted");
        em.persist(pending);
        em.persist(accepted);
        activity = new Activity().activityName("Original").activityTime(Instant.now()).creatorProfile(owner);
        em.persist(activity);
        invite = new ActivityInvite().activity(activity).inviteeProfile(guest).status(pending);
        em.persist(invite);
        message = new Message().content("Original").sentAt(Instant.now()).senderProfile(owner).receiverProfile(guest);
        em.persist(message);
        userSkill = new UserSkill().yearsOfExperience(1).userProfile(owner);
        em.persist(userSkill);
        em.flush();
        em.clear();
    }

    private UserProfile profile() {
        UserProfile profile = UserProfileResourceIT.createEntity(em);
        profile.setNickname("Original");
        em.persist(profile);
        return profile;
    }

    private String url(String type) {
        return switch (type) {
            case "activities" -> "/api/activities/" + activity.getId();
            case "activity-invites" -> "/api/activity-invites/" + invite.getId();
            case "messages" -> "/api/messages/" + message.getId();
            case "user-skills" -> "/api/user-skills/" + userSkill.getId();
            default -> "/api/user-profiles/" + owner.getId();
        };
    }

    private Map<String, Object> body(String type) {
        Map<String, Object> body = new HashMap<>();
        switch (type) {
            case "activities" -> body.putAll(
                Map.of("id", activity.getId(), "activityName", "Changed", "activityTime", Instant.now().toString())
            );
            case "activity-invites" -> body.putAll(Map.of("id", invite.getId(), "status", ref(accepted.getId())));
            case "messages" -> body.putAll(Map.of("id", message.getId(), "content", "Changed", "sentAt", Instant.now().toString()));
            case "user-skills" -> body.putAll(Map.of("id", userSkill.getId(), "yearsOfExperience", 9));
            default -> body.putAll(Map.of("id", owner.getId(), "nickname", "Changed", "user", ref(owner.getId())));
        }
        return body;
    }

    private static Map<String, Object> ref(Long id) {
        return Map.of("id", id);
    }

    private ResultActions send(MockHttpServletRequestBuilder request, UserProfile as, Object body) throws Exception {
        String authority = as == admin ? AuthoritiesConstants.ADMIN : AuthoritiesConstants.USER;
        request.with(user(as.getUser().getLogin()).authorities(new SimpleGrantedAuthority(authority)));
        if (body != null) {
            request.contentType(MediaType.APPLICATION_JSON).content(om.writeValueAsBytes(body));
        }
        ResultActions result = mvc.perform(request);
        em.flush();
        em.clear();
        return result;
    }

    @ParameterizedTest
    @ValueSource(strings = { "activities", "activity-invites", "messages", "user-skills", "user-profiles" })
    void strangerCannotChangeOrDelete(String type) throws Exception {
        Map<String, Object> patch = body(type);
        patch.remove("user");
        patch.remove("status");

        send(put(url(type)), stranger, body(type)).andExpect(status().isForbidden());
        send(patch(url(type)).contentType("application/merge-patch+json"), stranger, patch).andExpect(status().isForbidden());
        send(delete(url(type)), stranger, null).andExpect(status().isForbidden());

        assertThat(em.find(Activity.class, activity.getId()).getActivityName()).isEqualTo("Original");
        assertThat(em.find(ActivityInvite.class, invite.getId()).getStatus().getId()).isEqualTo(pending.getId());
        assertThat(em.find(Message.class, message.getId()).getContent()).isEqualTo("Original");
        assertThat(em.find(UserSkill.class, userSkill.getId()).getYearsOfExperience()).isEqualTo(1);
        assertThat(em.find(UserProfile.class, owner.getId()).getNickname()).isEqualTo("Original");
    }

    @ParameterizedTest
    @ValueSource(strings = { "activities", "messages", "user-skills", "user-profiles" })
    void ownerCanChange(String type) throws Exception {
        send(put(url(type)), owner, body(type)).andExpect(status().isOk());
    }

    @ParameterizedTest
    @ValueSource(strings = { "activities", "activity-invites", "messages", "user-skills" })
    void ownerCanDelete(String type) throws Exception {
        send(delete(url(type)), owner, null).andExpect(status().isNoContent());
    }

    @Test
    void administratorEditDoesNotTakeOverTheRecord() throws Exception {
        Map<String, Object> profile = body("user-profiles");
        profile.put("user", ref(admin.getId())); // what the edit screen sends today
        send(put(url("user-profiles")), admin, profile).andExpect(status().isOk());
        Map<String, Object> edited = body("activities");
        edited.put("creatorProfile", ref(admin.getId()));
        send(put(url("activities")), admin, edited).andExpect(status().isOk());

        assertThat(em.find(UserProfile.class, owner.getId()).getNickname()).isEqualTo("Changed");
        assertThat(em.find(UserProfile.class, admin.getId()).getNickname()).isEqualTo("Original");
        assertThat(em.find(Activity.class, activity.getId()).getCreatorProfile().getId()).isEqualTo(owner.getId());
    }

    @Test
    void onlyParticipantsAndAdministratorsCanReadAMessage() throws Exception {
        send(get(url("messages")), owner, null).andExpect(status().isOk());
        send(get(url("messages")), guest, null).andExpect(status().isOk());
        send(get(url("messages")), admin, null).andExpect(status().isOk());
        send(get(url("messages")), stranger, null).andExpect(status().isForbidden());
    }

    @Test
    void receiverCannotChangeOrDeleteAMessage() throws Exception {
        send(put(url("messages")), guest, body("messages")).andExpect(status().isForbidden());
        send(delete(url("messages")), guest, null).andExpect(status().isForbidden());
    }

    @Test
    void nobodyCanSendAMessageAsSomeoneElse() throws Exception {
        Map<String, Object> body = new HashMap<>(
            Map.of("content", "Hi", "sentAt", Instant.now().toString(), "receiverProfile", ref(guest.getId()))
        );
        send(post("/api/messages"), stranger, body)
            .andExpect(status().isCreated())
            .andExpect(jsonPath("$.senderProfile.id").value(stranger.getId()));
        body.put("senderProfile", ref(owner.getId()));
        send(post("/api/messages"), stranger, body).andExpect(status().isForbidden());
        send(post("/api/messages"), admin, body).andExpect(status().isForbidden());
    }

    @Test
    void newRecordsCannotBeCreatedForSomeoneElse() throws Exception {
        Map<String, Object> newActivity = new HashMap<>(Map.of("activityName", "New", "activityTime", Instant.now().toString()));
        send(post("/api/activities"), stranger, newActivity)
            .andExpect(status().isCreated())
            .andExpect(jsonPath("$.creatorProfile.id").value(stranger.getId()));
        newActivity.put("creatorProfile", ref(owner.getId()));
        send(post("/api/activities"), stranger, newActivity).andExpect(status().isForbidden());

        Map<String, Object> skill = Map.of("yearsOfExperience", 1, "userProfile", ref(owner.getId()));
        send(post("/api/user-skills"), stranger, skill).andExpect(status().isForbidden());
        Map<String, Object> profile = Map.of("nickname", "Fake", "user", ref(owner.getId()));
        send(post("/api/user-profiles"), stranger, profile).andExpect(status().isForbidden());
    }

    @Test
    void userCanCreateTheirOwnProfile() throws Exception {
        User user = UserResourceIT.createEntity(em);
        em.persist(user);
        UserProfile newcomer = new UserProfile().user(user);
        send(post("/api/user-profiles"), newcomer, Map.of("nickname", "Me", "user", ref(user.getId()))).andExpect(status().isCreated());
    }

    @Test
    void onlyTheOrganiserCanInviteAndCannotPresetTheReply() throws Exception {
        Map<String, Object> body = new HashMap<>(
            Map.of("activity", ref(activity.getId()), "inviteeProfile", ref(stranger.getId()), "status", ref(pending.getId()))
        );
        send(post("/api/activity-invites"), owner, body).andExpect(status().isCreated());
        send(post("/api/activity-invites"), stranger, body).andExpect(status().isForbidden());
        body.put("status", ref(accepted.getId()));
        send(post("/api/activity-invites"), owner, body).andExpect(status().isForbidden());
    }

    @Test
    void onlyTheInviteeCanReply() throws Exception {
        send(put(url("activity-invites")), owner, body("activity-invites")).andExpect(status().isForbidden());

        Map<String, Object> reply = body("activity-invites");
        reply.put("inviteeProfile", ref(stranger.getId())); // must not move the invite
        send(put(url("activity-invites")), guest, reply).andExpect(status().isOk());
        ActivityInvite saved = em.find(ActivityInvite.class, invite.getId());
        assertThat(saved.getStatus().getId()).isEqualTo(accepted.getId());
        assertThat(saved.getInviteeProfile().getId()).isEqualTo(guest.getId());
        assertThat(saved.getActivity().getId()).isEqualTo(activity.getId());
    }

    @Test
    void partialUpdateCannotReachLinkedRecords() throws Exception {
        Map<String, Object> body = Map.of(
            "id",
            invite.getId(),
            "activity",
            Map.of("id", activity.getId(), "activityName", "Hijacked", "activityTime", Instant.now().toString())
        );
        send(patch(url("activity-invites")).contentType("application/merge-patch+json"), guest, body).andExpect(status().isBadRequest());
        assertThat(em.find(Activity.class, activity.getId()).getActivityName()).isEqualTo("Original");
    }

    @Test
    void skillsCanBeCreatedByEveryoneAndDeletedOnlyByAdministrators() throws Exception {
        send(post("/api/skills"), stranger, Map.of("skillName", "New skill")).andExpect(status().isCreated());

        Skill skill = new Skill().skillName("Original");
        em.persist(skill);
        em.flush();
        String url = "/api/skills/" + skill.getId();
        Map<String, Object> body = Map.of("id", skill.getId(), "skillName", "Changed");
        send(get(url), stranger, null).andExpect(status().isOk());
        send(put(url), stranger, body).andExpect(status().isForbidden());
        send(patch(url).contentType("application/merge-patch+json"), stranger, body).andExpect(status().isForbidden());
        send(delete(url), stranger, null).andExpect(status().isForbidden());
        assertThat(em.find(Skill.class, skill.getId()).getSkillName()).isEqualTo("Original");

        send(put(url), admin, body).andExpect(status().isOk());
        send(delete(url), admin, null).andExpect(status().isNoContent());
    }

    @Test
    void everyoneCanReadCodeTablesButOnlyAdministratorsCanChangeThem() throws Exception {
        String url = "/api/code-tables/" + pending.getId();
        Map<String, Object> body = Map.of("id", pending.getId(), "codeKey", "changed");
        send(get(url), stranger, null).andExpect(status().isOk());
        send(post("/api/code-tables"), stranger, Map.of("codeKey", "new")).andExpect(status().isForbidden());
        send(put(url), stranger, body).andExpect(status().isForbidden());
        send(patch(url).contentType("application/merge-patch+json"), stranger, body).andExpect(status().isForbidden());
        send(delete(url), stranger, null).andExpect(status().isForbidden());
        assertThat(em.find(CodeTables.class, pending.getId()).getCodeKey()).isEqualTo("pending");
    }

    @Test
    void creatorsCanEditButNotDeleteTheirOwnSkills() throws Exception {
        // The creator comes from the signed-in user, whatever the request claims
        String created = send(post("/api/skills"), stranger, Map.of("skillName", "Tpyo", "createdBy", owner.getUser().getLogin()))
            .andExpect(status().isCreated())
            .andReturn()
            .getResponse()
            .getContentAsString();
        Long id = om.readTree(created).get("id").asLong();
        String url = "/api/skills/" + id;
        Map<String, Object> body = Map.of("id", id, "skillName", "Typo");

        send(put(url), owner, body).andExpect(status().isForbidden());
        send(patch(url).contentType("application/merge-patch+json"), owner, body).andExpect(status().isForbidden());
        send(put(url), stranger, body).andExpect(status().isOk());
        send(patch(url).contentType("application/merge-patch+json"), stranger, body).andExpect(status().isOk());
        send(put(url), stranger, body).andExpect(status().isOk());
        assertThat(em.find(Skill.class, id).getSkillName()).isEqualTo("Typo");
        send(delete(url), stranger, null).andExpect(status().isForbidden());
    }
}
