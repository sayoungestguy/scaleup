# ScaleUp: product redesign for business use

|        |                                                                                                    |
| ------ | -------------------------------------------------------------------------------------------------- |
| Status | Draft for review                                                                                   |
| Date   | 25 December 2026                                                                                   |
| Basis  | Read-through of the code on `main` (`9e4bca3`). The app was not run and no users were interviewed. |

## 1. Summary

ScaleUp helps employees teach each other skills. People list what they can teach and what they want to learn, set up learning activities, invite colleagues and message them.

The idea suits a business, but the product does not yet deliver it. Its screens mirror database tables (Activity, Activity Invite, User Skill, Code Tables), so employees have to connect the steps themselves. The most important question, **"who here can teach me this?"**, cannot be answered at all.

This document recommends three things, in this order:

1. **Make it safe and able to grow.** Any signed-in user can currently change other people's data, and key forms are likely to stop working once a company has more than 20 users.
2. **Redesign around one journey:** find a colleague, request a session, meet, give feedback.
3. **Give the business a reason to pay:** team structure, skills-gap reporting, single sign-on and calendar integration.

Do not pilot with a real company until phase 0 (section 8) is complete.

## 2. Context

### 2.1 Who it is for

ScaleUp is an **internal tool used within one company**, not a public marketplace (confirmed by the product owner, 25 December 2026).

| User                    | What they need                                        | How ScaleUp serves them today                                   |
| ----------------------- | ----------------------------------------------------- | --------------------------------------------------------------- |
| **Learner**             | Find someone credible and book time with them         | Can search skill names and activities, but not people by skill  |
| **Teacher**             | Share knowledge without much admin, and be recognised | Must create an activity, then a separate invite for each person |
| **Manager**             | See the team's skills and gaps                        | Nothing                                                         |
| **HR or learning lead** | Drive adoption and prove value                        | Nothing                                                         |
| **Administrator**       | Manage people, access and the skill list              | Basic user, skill and code-table screens                        |

Managers and HR usually sponsor a tool like this, and they are the two groups with nothing to use.

### 2.2 What exists today

- **Stack:** Spring Boot and React monolith generated with JHipster 8.6, MySQL in production, username/email and password sign-in.
- **Data:** user profile, skill, user skill (teach or learn, with years of experience), activity, activity invite, message.
- **Worth keeping:** the teach/learn model, the activity and invite concepts, filtering already built into most list APIs, and an audit trail that can support compliance.

## 3. What gets in the way today

### 3.1 The core journey is broken

| Step                  | What happens now                                                                                        | Effect                                                                  | Source                                  |
| --------------------- | ------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------- | --------------------------------------- |
| Set up a profile      | Main pages redirect to a profile form without explanation. Skills are added elsewhere, one at a time.   | People leave before listing any skills, so there is nothing to match on | `activity.tsx`, `user-skill-update.tsx` |
| Find a teacher        | "User Skills" search returns skill names and activities, never the people who have the skill            | **The main promise is unmet**                                           | `searchAppActivity.tsx`                 |
| View a person         | People in search results are not clickable                                                              | Dead end                                                                | `commonNameCard.tsx`                    |
| Join an activity      | A found activity has no join or request button                                                          | Dead end; only the organiser can act                                    | `activity-detail.tsx`                   |
| Invite people         | A separate form, one person at a time. The organiser also picks the reply status, including "Accepted". | Slow, and the status cannot be trusted                                  | `activity-invite-update.tsx`            |
| Reply to an invite    | Open "Edit", change a status dropdown, save                                                             | No clear Accept or Decline                                              | `activity-invite.tsx`                   |
| Know you were invited | No email or in-app alert                                                                                | Invites are missed                                                      | `MailService.java`                      |
| Remember to attend    | Home lists only activities you **created**, not ones you accepted                                       | Attendees see nothing upcoming                                          | `home.tsx`                              |
| Follow up             | No attendance, feedback or completion                                                                   | No evidence of value                                                    | n/a                                     |

### 3.2 Everyday usability

**Navigation and language**

- The core features sit in one "Learning Hub" dropdown, using table names such as "Activity Invite".
- The home page leads with marketing text and a user guide, even for signed-in users. The guide describes uploading a profile picture, which the app does not support.
- Footer links to About, Contact, FAQ and Help Center have no pages behind them. The newsletter form shows a "Subscribed" message but saves nothing.

**Misleading behaviour**

- Another person's profile shows **your** email address, because the page uses the signed-in account's email.
- "Edit Profile" and the skill Edit and Delete buttons appear on everyone's profile.
- Activity column headings change their sort arrow but not the order.
- New activities default to midnight today, which is already past.
- Activity details has an Edit button that no link in the app can make appear.
- Invites are filtered in the browser after a page is loaded, so a page can look empty when later pages contain your invites.

**Messages**

- Messages are a table with View, Edit and Delete, not conversations.
- The sender appears as a numeric ID, and there is no read state.
- The page reloads the list **twice a second**, which adds server load with every open tab.

**Inclusion and accessibility**

- The only profile picture options are "Male" and "Female", and one is required. Anything other than "Male" displays the female image. Both load from an external image host.
- Many layouts use fixed sizes, including 200px of padding on the profile card, which will not fit phones.
- Dates use `DD/MM/YY`, which is ambiguous across regions, and no time zone is shown.

### 3.3 Blockers for business use

| #   | Problem                                                                                                                                                                                                                                | Why it matters                                                                                                |
| --- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------- |
| B1  | **No ownership checks.** Profile, activity, invite and message APIs check that you are signed in, not that the record is yours. Any user can read or change a message by its ID, edit another person's profile or answer their invite. | Privacy breach; would fail a customer's security review                                                       |
| B2  | **Code tables are open to all users.** The admin-only rule in `SecurityConfiguration.java` comes after a broader rule that already matches, so it never applies.                                                                       | Any user can break statuses for everyone                                                                      |
| B3  | **Credentials are stored in the repository**, including the production database and mail passwords and token-signing keys (`application-prod.yml`, `application-dev.yml`, `.yo-rc.json`).                                              | Anyone with repository access could misuse them. Replace them; deleting the lines leaves them in Git history. |
| B4  | **Production traffic is not encrypted by the app.** It listens on port 80, email links use `http://`, and the database connection sets `useSSL=false`.                                                                                 | Passwords may be exposed unless something in front of the app handles this                                    |
| B5  | **Dropdowns load only the first 20 records**, the framework's default page size. This affects colleagues, skills and message recipients. Profile creation looks up the user in the same list.                                          | Beyond 20 users, newer staff may be **unable to create a profile**, and so be locked out of the main pages    |
| B6  | **Skill types and statuses rely on fixed database IDs** (1 to 5), and search hides profile 1 as "the admin".                                                                                                                           | Fails silently if a customer's data is loaded in a different order                                            |

B5 is inferred from the code. Confirm it first by testing with 25 users.

## 4. Goals

**Goals**

1. A new employee can list skills and find a relevant colleague in their first visit.
2. Requesting, accepting and attending a session needs no training.
3. HR can show participation and skills coverage without a spreadsheet.
4. The product can pass a typical customer security review.

**Not goals for now:** a course library, paid sessions, public sign-up across companies, video calling, native mobile apps. Integrate with tools companies already have instead.

### Measures

The main measure is **completed sessions per 100 active employees per month**, because it only rises when the whole journey works.

| Measure    | Definition                                                          | Pilot target\* |
| ---------- | ------------------------------------------------------------------- | -------------- |
| Activation | New users with at least one teach and one learn skill within 7 days | 60%            |
| Match rate | Skill searches that return at least one available teacher           | 70%            |
| Response   | Requests answered within 2 working days                             | 75%            |
| Completion | Accepted sessions marked complete                                   | 80%            |
| Usefulness | Learners who rate a session useful                                  | 85%            |

\*Starting assumptions, not benchmarks. No usage data is collected today, so replace them with real baselines after the first month.

## 5. Proposed experience

### 5.1 Principles

1. **Start from the task, not the table.** "Request a session", not "Create Activity Invite".
2. **Always offer a next step.** Every person, skill and session leads somewhere.
3. **Use what we know.** Never ask for an ID, a status or the user's own name.
4. **Ask for little.** Teaching is voluntary, so each extra field costs participation.
5. **Private by default.** Managers see skills and participation, never messages or individual feedback.

### 5.2 Navigation

| Today                                    | Proposed                                                 |
| ---------------------------------------- | -------------------------------------------------------- |
| Home                                     | **Home**: what needs my attention                        |
| Learning Hub > Search ScaleUp Network    | **Find**: people, skills and sessions                    |
| Learning Hub > Activity, Activity Invite | **Sessions**: upcoming, requests, past                   |
| Learning Hub > Message                   | **Messages**, with an unread count                       |
| (none)                                   | **Insights**: managers and HR only                       |
| Administration (5 items)                 | **Admin**: people, skills, settings                      |
| My Account > Profile                     | Avatar menu: my profile, notification settings, sign out |

Wording changes: Activity becomes **Session**, Activity Invite becomes **Invitation** or **Request**, Skills Attained becomes **Can teach**, and Skills Goals becomes **Wants to learn**. Code Tables is removed from the interface.

### 5.3 First visit

Replace the redirect to a blank form with three short steps:

1. **About you:** name, role and team, filled in from the company directory where available. Photo optional; initials by default.
2. **What can you help with?** Pick skills by typing, and choose a level.
3. **What do you want to learn?** Pick skills, then go straight to matching colleagues.

Steps 2 and 3 can be skipped, with a reminder on Home. Replace "years of experience" with **Can help beginners / Experienced / Expert**: it is quicker to answer and more useful to a learner. Learning goals should not ask for experience at all; today the form requires it.

### 5.4 Home

```
+----------------------------------------------------------------+
| ScaleUp   Home  Find  Sessions  Messages (2)          [AK]     |
+----------------------------------------------------------------+
| What do you want to learn?  [ Search skills or people      ]   |
|                                                                |
| NEEDS YOUR REPLY (1)                                           |
|  Mei Tan asked for help with SQL basics                        |
|  Thu 14 Jan, 15:00 SGT, 45 min      [Accept] [Suggest time]    |
|                                                                |
| COMING UP                                                      |
|  Intro to Terraform with Sam Lee    Fri 15 Jan, 10:00 SGT      |
|                                                                |
| PEOPLE WHO CAN HELP YOU LEARN                                  |
|  [Sam Lee: Terraform]  [Priya N: Data analysis]   See all      |
+----------------------------------------------------------------+
```

A new user with nothing scheduled sees the setup steps instead of an empty table. The introduction and guide move to a Help page.

### 5.5 Find

One search box replaces the choice of search type. Results lead with people.

```
Find:  [ terraform                       ]
       Team: Any    Level: Any    [x] Available to teach

PEOPLE WHO CAN TEACH TERRAFORM (3)
 [SL] Sam Lee, Platform Engineer, Infrastructure
      Expert, 6 sessions completed     [View] [Request session]

OPEN SESSIONS (1)
 Intro to Terraform, Fri 15 Jan, 10:00 SGT, 4 of 10 places left
                                                       [Join]
```

If nobody matches, offer **"Tell me when someone can teach this"**. It turns a dead end into demand data for HR.

### 5.6 Sessions

One concept covers both existing uses:

- **One-to-one:** a learner requests, and the teacher accepts, declines or suggests another time.
- **Group:** a teacher publishes a session. It is either open to join or invitation only, with an optional limit on places.

Creating a group session and inviting several people happens on **one form**. Required fields are skill, date and time, length, and place or meeting link. The title is suggested from the skill.

```
Request:  Requested --> Accepted --> Completed
              |             |
              +-> Declined  +-> Cancelled
              +-> New time suggested (goes back for a reply)
```

- Only the invited person can accept or decline an invitation; only the teacher can answer a learner's request.
- Start times must be in the future. Length is in minutes, not whole hours only.
- After the end time, both people are asked "Did this happen?" The learner also gets one question: "Was it useful?"
- Cancelling keeps the record and tells everyone. Today, deletion removes the activity and its invites without notice.

### 5.7 Profile

- Others see name, role, team, can teach, wants to learn, and **Request session** and **Message** buttons.
- Editing controls appear only on your own profile.
- Teachers can set **Available**, **Limited** or **Not now**, so popular people are not overloaded.

### 5.8 Messages and notifications

Messages become conversations by person, linked to a session where relevant. Keep this simple: most companies already use Slack or Teams, so ScaleUp should notify people there, not compete.

| Event                                      | In app | Email                        | Slack/Teams (later) |
| ------------------------------------------ | ------ | ---------------------------- | ------------------- |
| New request or invitation                  | Yes    | Yes                          | Yes                 |
| Accepted, declined, moved or cancelled     | Yes    | Yes, with calendar file      | Yes                 |
| Reminder one day before                    | Yes    | Yes                          | Yes                 |
| New message                                | Yes    | Only if unread for some time | No                  |
| Weekly summary for people with no activity | No     | Yes, optional                | No                  |

Users can turn off everything except changes to sessions they have accepted.

### 5.9 Insights for managers and HR

- **Skills coverage:** how many people can teach each skill compared with how many want to learn it.
- **Gaps:** skills with learners but no teachers, or with only one teacher.
- **Participation:** sessions completed by team and month.
- **Export** to CSV.

Do not show rankings of individuals, private messages or named feedback. Hide feedback results for groups smaller than five. If staff think ScaleUp is monitoring them, they will stop listing what they want to learn.

### 5.10 Admin

- Import people from CSV first, then sync from the company directory.
- Manage skills with categories and merging of duplicates. Anyone can add a skill and edit the ones they added; only administrators can edit any skill or delete one.
- Set company name, logo, time zone and allowed email domains.
- Deactivating a leaver cancels their future sessions and tells attendees.

### 5.11 Visual and accessibility standards

- Keep Bootstrap, but define one set of colours, spacing and type sizes, and remove inline styles as each screen is rebuilt.
- Use cards for people and sessions. Keep tables for admin screens.
- One main action per screen. Red only for destructive actions; today "Edit Profile" is red.
- Dates read `Fri 15 Jan 2027, 10:00 SGT`, in the viewer's time zone.
- Errors say what to do. Today a failed field can show only `Error on field "User"`.
- Meet WCAG 2.2 AA: keyboard use, visible focus, labels and contrast. Design from 360px wide upwards.

## 6. Requirements and priorities

Size is relative: S, M or L.

| ID  | Requirement                                                                                           | Priority               | Size | Phase |
| --- | ----------------------------------------------------------------------------------------------------- | ---------------------- | ---- | ----- |
| R1  | Users can change only their own data; messages visible only to participants (built, not yet released) | Must                   | M    | 0     |
| R2  | Replace exposed credentials and load them from outside the repository                                 | Must                   | S    | 0     |
| R3  | Encrypted connections to the app and database                                                         | Must                   | S    | 0     |
| R4  | Pickers search the server; profile creation uses the signed-in user                                   | Must                   | M    | 0     |
| R5  | Fix wrong email on profiles, sorting, dead links and fake newsletter form                             | Must                   | S    | 0     |
| R6  | Find people by skill they teach                                                                       | Must                   | M    | 1     |
| R7  | Request, join, accept, decline                                                                        | Must                   | L    | 1     |
| R8  | In-app and email notifications                                                                        | Must                   | M    | 1     |
| R9  | New navigation, Home and guided setup                                                                 | Must                   | L    | 1     |
| R10 | Calendar file with each confirmed session                                                             | Should                 | S    | 1     |
| R11 | Completion and one-question feedback                                                                  | Must                   | M    | 2     |
| R12 | Teams and a manager role                                                                              | Must                   | M    | 2     |
| R13 | Insights and CSV export                                                                               | Must                   | L    | 2     |
| R14 | Skill categories and merging                                                                          | Should                 | M    | 2     |
| R15 | Conversation view for messages                                                                        | Should                 | M    | 2     |
| R16 | Single sign-on (OIDC, then SAML if customers need it)                                                 | Must before wider sale | M    | 3     |
| R17 | Google and Outlook calendar sync; Slack or Teams alerts                                               | Should                 | L    | 3     |
| R18 | Directory sync, data retention and personal data export                                               | Should                 | L    | 3     |

### Acceptance criteria for the core journey

- **R1:** a user who requests or changes another person's message, profile, skill or invitation through the API is refused, and an automated test proves it for every endpoint.
- **R4:** in a company with 500 users, the newest user can create a profile and be found, invited and messaged.
- **R6:** searching for a skill lists available people who teach it, each with a working **Request session** button. People marked "Not now" are hidden by default.
- **R7:** the recipient can accept in one click. The organiser cannot set someone else's reply. A full session cannot be joined.
- **R8:** both people are notified of every status change. A failed email does not stop the action.

## 7. Technical changes

Evolve the current application; nothing here needs a rewrite.

### Data

| Entity                             | Change                                                                                                                     |
| ---------------------------------- | -------------------------------------------------------------------------------------------------------------------------- |
| `UserProfile`                      | Add team, availability, time zone. Replace `profilePicture` choice with an optional uploaded photo.                        |
| `UserSkill`                        | Add level. Make years optional. Prevent duplicate entries for the same person, skill and type.                             |
| `Skill`                            | Add category and status (active, merged).                                                                                  |
| `Activity`                         | Add format, capacity, visibility, meeting link and status. Store length in minutes, converting existing hour values.       |
| `ActivityInvite`                   | Add direction (invitation or request), responded time and suggested time. Drop `willParticipate`, which duplicates status. |
| `Notification`, `Feedback`, `Team` | New.                                                                                                                       |

- Replace ID-based lookups with stable codes. `code_key` already holds `teach`, `learn`, `pending`, `accepted` and `declined`.
- `Notification` existed earlier and was removed in commit `d53a77f`. That version is a useful starting point. Two uncommitted `NotificationCriteria` files are also in the working folder; decide whether to use or discard them.

### API

| Need                     | Proposal                                                                                |
| ------------------------ | --------------------------------------------------------------------------------------- |
| Find teachers            | `GET /api/people?skill=&team=&availability=` returning names, roles and skills together |
| Identify me              | `GET /api/me/profile`, replacing repeated lookups by `createdBy`                        |
| Sessions I attend or run | `GET /api/me/sessions?when=upcoming`                                                    |
| Request or reply         | `POST /api/sessions/{id}/join`, `POST /api/invitations/{id}/accept` and `/decline`      |
| Insights                 | `GET /api/insights/skills-coverage`, restricted by role                                 |

- The server sets the creator, sender and status. The browser must not send them.
- Return names with IDs. Several lists currently make an extra request for each activity, person, skill and status name.
- Replace twice-a-second message polling with a slower check, stopped when the tab is hidden. Consider live updates only if usage justifies it.

### Multiple customers

Start with **one deployment per customer**. It keeps data separate without changing every query, and suits a small number of pilots. Revisit shared hosting when running separate copies costs more than building tenant separation.

## 8. Delivery plan

| Phase                   | Outcome    | Move on when                                                            |
| ----------------------- | ---------- | ----------------------------------------------------------------------- |
| **0. Safe to pilot**    | R1 to R5   | Access tests pass; works with 500 users; old credentials no longer work |
| **1. The core journey** | R6 to R10  | 5 of 6 test users request a session without help                        |
| **2. Proof of value**   | R11 to R15 | A pilot sponsor uses Insights in a real decision                        |
| **3. Ready to sell**    | R16 to R18 | A customer's IT team approves it                                        |

**If only one thing is built after phase 0, build R6 with a Request button.** It tests the central idea at the lowest cost.

**Pilot:** one company, two or three departments, 50 to 150 people, for 8 weeks. Before launch, ask 15 to 20 willing teachers to list their skills so that early searches find someone.

## 9. Risks

| Risk                                                 | Response                                                 |
| ---------------------------------------------------- | -------------------------------------------------------- |
| Too few teachers, so searches come back empty        | Recruit teachers before launch; record unmet demand      |
| Popular experts are overloaded                       | Availability setting; encourage group sessions           |
| Staff see it as monitoring                           | Privacy rules in 5.9, stated plainly in the product      |
| Managers do not allow time for it                    | Agree a time allowance with the sponsor before the pilot |
| It competes with Slack, Teams or a learning platform | Integrate, and stay focused on matching people           |

## 10. Decisions needed

| #   | Question                                         | Recommendation                                                                              |
| --- | ------------------------------------------------ | ------------------------------------------------------------------------------------------- |
| 1   | Internal company tool or open marketplace?       | **Decided:** internal tool                                                                  |
| 2   | Can managers see what individuals want to learn? | Only if the employee agrees; team totals otherwise                                          |
| 3   | Can anyone add a skill?                          | **Decided:** anyone can add and creators can edit their own; only administrators can delete |
| 4   | Which integration comes first?                   | Whichever the pilot company uses for calendar and sign-in                                   |
| 5   | Who pays, and how?                               | Test per-employee pricing with HR sponsors during the pilot                                 |

**Before building phase 1:** interview five employees, two managers and two HR leads, and test a clickable version of Home, Find and Request. The problems in section 3 come from code; the priorities in section 6 are judgement and should be checked with real users.
