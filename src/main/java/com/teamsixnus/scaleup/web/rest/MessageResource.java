package com.teamsixnus.scaleup.web.rest;

import com.teamsixnus.scaleup.domain.User;
import com.teamsixnus.scaleup.repository.MessageRepository;
import com.teamsixnus.scaleup.security.AuthoritiesConstants; // Adjust the package if needed
import com.teamsixnus.scaleup.security.SecurityUtils; // Adjust the package if needed
import com.teamsixnus.scaleup.service.MessageQueryService;
import com.teamsixnus.scaleup.service.MessageService;
import com.teamsixnus.scaleup.service.MessageService; // Adjust the package if needed
import com.teamsixnus.scaleup.service.OwnershipService;
import com.teamsixnus.scaleup.service.UserService; // Ensure this import matches your actual UserService package
import com.teamsixnus.scaleup.service.criteria.MessageCriteria;
import com.teamsixnus.scaleup.service.dto.MessageDTO;
import com.teamsixnus.scaleup.web.rest.errors.BadRequestAlertException;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;
import java.net.URI;
import java.net.URISyntaxException;
import java.util.List;
import java.util.Objects;
import java.util.Optional;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Pageable; // Import for Pageable
import org.springframework.http.HttpHeaders;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.servlet.support.ServletUriComponentsBuilder;
import tech.jhipster.web.util.HeaderUtil;
import tech.jhipster.web.util.PaginationUtil;
import tech.jhipster.web.util.ResponseUtil;

/**
 * REST controller for managing {@link com.teamsixnus.scaleup.domain.Message}.
 */
@RestController
@RequestMapping("/api/messages")
public class MessageResource {

    private static final Logger log = LoggerFactory.getLogger(MessageResource.class);

    private static final String ENTITY_NAME = "message";

    @Value("${jhipster.clientApp.name}")
    private String applicationName;

    private final MessageService messageService;

    private final OwnershipService ownershipService;

    private final MessageRepository messageRepository;

    private final MessageQueryService messageQueryService;

    private final UserService userService;

    // public MessageResource(MessageService messageService, MessageRepository messageRepository, MessageQueryService messageQueryService) {
    //     this.messageService = messageService;
    //     this.messageRepository = messageRepository;
    //     this.messageQueryService = messageQueryService;
    // }

    public MessageResource(
        MessageService messageService,
        MessageRepository messageRepository,
        UserService userService,
        MessageQueryService messageQueryService,
        OwnershipService ownershipService
    ) {
        this.ownershipService = ownershipService;
        this.messageService = messageService;
        this.messageRepository = messageRepository;
        this.userService = userService;
        this.messageQueryService = messageQueryService;
    }

    /**
     * {@code POST  /messages} : Create a new message.
     *
     * @param messageDTO the messageDTO to create.
     * @return the {@link ResponseEntity} with status {@code 201 (Created)} and with body the new messageDTO, or with status {@code 400 (Bad Request)} if the message has already an ID.
     * @throws URISyntaxException if the Location URI syntax is incorrect.
     */
    @PostMapping("")
    public ResponseEntity<MessageDTO> createMessage(@Valid @RequestBody MessageDTO messageDTO) throws URISyntaxException {
        log.debug("REST request to save Message : {}", messageDTO);
        if (messageDTO.getId() != null) {
            throw new BadRequestAlertException("A new message cannot already have an ID", ENTITY_NAME, "idexists");
        }
        // Nobody, administrators included, may send a message in someone else's name
        if (messageDTO.getSenderProfile() != null && !ownershipService.isCurrentUser(messageDTO.getSenderProfile())) {
            throw ownershipService.denied();
        }
        messageDTO.setSenderProfile(ownershipService.ownerForNewRecord(messageDTO.getSenderProfile()));
        messageDTO = messageService.save(messageDTO);
        return ResponseEntity.created(new URI("/api/messages/" + messageDTO.getId()))
            .headers(HeaderUtil.createEntityCreationAlert(applicationName, false, ENTITY_NAME, messageDTO.getId().toString()))
            .body(messageDTO);
    }

    /**
     * {@code PUT  /messages/:id} : Updates an existing message.
     *
     * @param id the id of the messageDTO to save.
     * @param messageDTO the messageDTO to update.
     * @return the {@link ResponseEntity} with status {@code 200 (OK)} and with body the updated messageDTO,
     * or with status {@code 400 (Bad Request)} if the messageDTO is not valid,
     * or with status {@code 500 (Internal Server Error)} if the messageDTO couldn't be updated.
     * @throws URISyntaxException if the Location URI syntax is incorrect.
     */
    @PutMapping("/{id}")
    public ResponseEntity<MessageDTO> updateMessage(
        @PathVariable(value = "id", required = false) final Long id,
        @Valid @RequestBody MessageDTO messageDTO
    ) throws URISyntaxException {
        log.debug("REST request to update Message : {}, {}", id, messageDTO);
        if (messageDTO.getId() == null) {
            throw new BadRequestAlertException("Invalid id", ENTITY_NAME, "idnull");
        }
        if (!Objects.equals(id, messageDTO.getId())) {
            throw new BadRequestAlertException("Invalid ID", ENTITY_NAME, "idinvalid");
        }

        if (!messageRepository.existsById(id)) {
            throw new BadRequestAlertException("Entity not found", ENTITY_NAME, "idnotfound");
        }

        MessageDTO stored = messageService
            .findOne(id)
            .orElseThrow(() -> new BadRequestAlertException("Entity not found", ENTITY_NAME, "idnotfound"));
        requireCanEdit(stored);
        messageDTO.setSenderProfile(stored.getSenderProfile()); // the owner never changes
        messageDTO = messageService.update(messageDTO);
        return ResponseEntity.ok()
            .headers(HeaderUtil.createEntityUpdateAlert(applicationName, false, ENTITY_NAME, messageDTO.getId().toString()))
            .body(messageDTO);
    }

    /**
     * {@code PATCH  /messages/:id} : Partial updates given fields of an existing message, field will ignore if it is null
     *
     * @param id the id of the messageDTO to save.
     * @param messageDTO the messageDTO to update.
     * @return the {@link ResponseEntity} with status {@code 200 (OK)} and with body the updated messageDTO,
     * or with status {@code 400 (Bad Request)} if the messageDTO is not valid,
     * or with status {@code 404 (Not Found)} if the messageDTO is not found,
     * or with status {@code 500 (Internal Server Error)} if the messageDTO couldn't be updated.
     * @throws URISyntaxException if the Location URI syntax is incorrect.
     */
    @PatchMapping(value = "/{id}", consumes = { "application/json", "application/merge-patch+json" })
    public ResponseEntity<MessageDTO> partialUpdateMessage(
        @PathVariable(value = "id", required = false) final Long id,
        @NotNull @RequestBody MessageDTO messageDTO
    ) throws URISyntaxException {
        log.debug("REST request to partial update Message partially : {}, {}", id, messageDTO);
        if (messageDTO.getId() == null) {
            throw new BadRequestAlertException("Invalid id", ENTITY_NAME, "idnull");
        }
        if (!Objects.equals(id, messageDTO.getId())) {
            throw new BadRequestAlertException("Invalid ID", ENTITY_NAME, "idinvalid");
        }

        if (!messageRepository.existsById(id)) {
            throw new BadRequestAlertException("Entity not found", ENTITY_NAME, "idnotfound");
        }

        messageService.findOne(id).ifPresent(this::requireCanEdit);
        // A partial update would write into the linked records themselves, which may belong to someone else
        if (messageDTO.getSenderProfile() != null || messageDTO.getReceiverProfile() != null) {
            throw new BadRequestAlertException("Linked records cannot be changed by a partial update", ENTITY_NAME, "linkedrecord");
        }

        Optional<MessageDTO> result = messageService.partialUpdate(messageDTO);

        return ResponseUtil.wrapOrNotFound(
            result,
            HeaderUtil.createEntityUpdateAlert(applicationName, false, ENTITY_NAME, messageDTO.getId().toString())
        );
    }

    // /**
    //  * {@code GET  /messages} : get all the messages.
    //  *
    //  * @param pageable the pagination information.
    //  * @param criteria the criteria which the requested entities should match.
    //  * @return the {@link ResponseEntity} with status {@code 200 (OK)} and the list of messages in body.
    //  */
    // @GetMapping("")
    // public ResponseEntity<List<MessageDTO>> getAllMessages(
    //     MessageCriteria criteria,
    //     @org.springdoc.core.annotations.ParameterObject Pageable pageable
    // ) {
    //     log.debug("REST request to get Messages by criteria: {}", criteria);

    //     Page<MessageDTO> page = messageQueryService.findByCriteria(criteria, pageable);
    //     HttpHeaders headers = PaginationUtil.generatePaginationHttpHeaders(ServletUriComponentsBuilder.fromCurrentRequest(), page);
    //     return ResponseEntity.ok().headers(headers).body(page.getContent());
    // }

    // @GetMapping("")
    // public ResponseEntity<List<MessageDTO>> getAllMessages(@org.springdoc.core.annotations.ParameterObject Pageable pageable) {
    //     log.debug("REST request to get a page of Messages");
    //     // Get the current user
    //     Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
    //     String username = authentication.getName();
    //     // Get the user details from the user service
    //     User user = userService.getUserByLogin(username);
    //     Long userId = user.getId();
    //     // Fetch messages for the current user
    //     Page<MessageDTO> page = messageService.findAllForUser(userId, pageable);
    //     HttpHeaders headers = PaginationUtil.generatePaginationHttpHeaders(ServletUriComponentsBuilder.fromCurrentRequest(), page);
    //     return ResponseEntity.ok().headers(headers).body(page.getContent());
    // }
    @GetMapping("")
    public ResponseEntity<List<MessageDTO>> getAllMessages(
        MessageCriteria criteria,
        @org.springdoc.core.annotations.ParameterObject Pageable pageable
    ) {
        log.debug("REST request to get messages");

        // Get the current user
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        String username = authentication.getName();

        // Get the user details from the user service
        User user = userService.getUserByLogin(username);
        Long userId = user.getId();

        // Check if logged in user is admin
        boolean isAdmin = SecurityUtils.isCurrentUserInRole(AuthoritiesConstants.ADMIN);

        Page<MessageDTO> page; // Declare page here
        HttpHeaders headers; // Declare headers here

        if (isAdmin) {
            // Fetch all messages for admins
            page = messageQueryService.findByCriteria(criteria, pageable); // Use existing 'page' variable
        } else {
            // Fetch messages for the current user
            page = messageService.findAllForUser(userId, pageable);
        }

        // Generate headers after determining the page
        headers = PaginationUtil.generatePaginationHttpHeaders(ServletUriComponentsBuilder.fromCurrentRequest(), page);

        return ResponseEntity.ok().headers(headers).body(page.getContent());
    }

    // /**
    //  * {@code GET  /messages/count} : count all the messages.
    //  *
    //  * @param criteria the criteria which the requested entities should match.
    //  * @return the {@link ResponseEntity} with status {@code 200 (OK)} and the count in body.
    //  */
    // @GetMapping("/count")
    // public ResponseEntity<Long> countMessages(MessageCriteria criteria) {
    //     log.debug("REST request to count Messages by criteria: {}", criteria);
    //     return ResponseEntity.ok().body(messageQueryService.countByCriteria(criteria));
    // }

    /**
     * {@code GET  /messages/:id} : get the "id" message.
     *
     * @param id the id of the messageDTO to retrieve.
     * @return the {@link ResponseEntity} with status {@code 200 (OK)} and with body the messageDTO, or with status {@code 404 (Not Found)}.
     */
    @GetMapping("/{id}")
    public ResponseEntity<MessageDTO> getMessage(@PathVariable("id") Long id) {
        log.debug("REST request to get Message : {}", id);
        Optional<MessageDTO> messageDTO = messageService.findOne(id);
        messageDTO.ifPresent(stored -> ownershipService.requireAnyOwnerOrAdmin(stored.getSenderProfile(), stored.getReceiverProfile()));
        return ResponseUtil.wrapOrNotFound(messageDTO);
    }

    /**
     * {@code DELETE  /messages/:id} : delete the "id" message.
     *
     * @param id the id of the messageDTO to delete.
     * @return the {@link ResponseEntity} with status {@code 204 (NO_CONTENT)}.
     */
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteMessage(@PathVariable("id") Long id) {
        log.debug("REST request to delete Message : {}", id);
        messageService.findOne(id).ifPresent(this::requireCanEdit);
        messageService.delete(id);
        return ResponseEntity.noContent()
            .headers(HeaderUtil.createEntityDeletionAlert(applicationName, false, ENTITY_NAME, id.toString()))
            .build();
    }

    private void requireCanEdit(MessageDTO stored) {
        ownershipService.requireAnyOwnerOrAdmin(stored.getSenderProfile());
    }
}
