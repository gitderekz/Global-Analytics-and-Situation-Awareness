DEVELOP THIS SYSTEM FROM THE INFORMATION GIVEN BELOW:

MY WEB SYSTEM IDEA THAT I GAVE AN AI:
what do  you know about racism/less-priority towards saving black people in hotels/restaurants/picnics which is done by servants in [east africa,Whole africa,europe,north and south america, australia and asia]?

I want to fight [racism, bullying, poor treatment/services in all private and government offices/areas/sectors] for both individual perpetrators or collective perpetrators.
Now if i had to make a simple/playful system/web app to expose and combat these wicked behaviors with reactjs for frontend and nodejs for backend, to register[all available info of the perpetrator's[names,images,department,e.t.c], their workplace's[name,location(lat,lon for map labelling),street,district,region,country,continent],reason&evidence[writings,images,videos,e.t.c]] and users should be able to evil-rate, comment,e.t.c about the perpetrator's  racism in all places around the globe
users should only register&login by nicknames,password,avatar(optional)
system should have light/dark modes, localizations[swahili,english,mandarin,russian,chinese,spanish,french,german,korea,portugese,zulu,], websocket notifications, under registered perpetrators event/topic should have nice chatting features[@replies,stickers,emojis,gifs,text  formattings,attachments images,video,],
should have nice/beautiful listings of all events and filters, should have beautiful user interface, different screen sizes adaptability & responsivity across all devices.
we use mysql db, multer for storing media in backend directories, refresh token

Create a simple and comprehensive guidance to prompt an AI to make implement/develop this complete system
===============
AI RESONSE ON IMPLEMENTATION/DEVELOPMENT
===============

Your idea addresses a serious global problem: **racism, racial discrimination, negligence, bullying, humiliation, unequal treatment, and deliberate denial of services based on skin colour, ethnicity, nationality, or other personal characteristics.**

I would approach this as a global accountability and incident-reporting platform, not simply a website for exposing people.

There is one important distinction: the system should expose **documented misconduct and institutional failures**, while protecting innocent people from false accusations, harassment, doxxing, and mob attacks.

Let's turn your idea into a development specification that an AI coding agent can follow.

# 1\. Understanding the problem

The behaviours you want to address can occur in many environments:

- Hotels, restaurants, resorts and accommodation facilities.
- Beaches, swimming pools, parks and picnic areas.
- Airports, airlines and public transportation.
- Government offices and private institutions.
- Hospitals, schools, universities and workplaces.
- Shopping centres, entertainment venues and tourist attractions.
- Religious institutions and other public-facing organisations.

Examples of potentially discriminatory behaviour include:

- Giving Black customers less attention than other customers.
- Deliberately delaying or refusing services because of race.
- Providing inferior accommodation or seating.
- Treating Black customers with disrespect while treating others politely.
- Prioritising customers of other races despite equal service conditions.
- Racial insults, humiliation and intimidation.
- Applying different rules to customers based on skin colour.
- Failing to protect customers from racial harassment.

Importantly, the platform should distinguish between intentional racism, institutional discrimination, negligence, poor customer service and misunderstandings.

These categories should not automatically be treated as equivalent.

# 2\. Proposed system

**Suggested project name: GLOBAL JUSTICE WATCH**

Other possible names:

- EqualWatch
- RacismAlert
- JusticeTrack
- EqualRights Global
- FairTreatment

### Main objective

Develop a multilingual global web application where individuals can anonymously register accounts using nicknames, report discriminatory incidents, submit supporting evidence, discuss reported incidents, follow investigations and hold institutions accountable through transparent reporting.

### Geographical coverage

The application should support:

1. East Africa.
2. West Africa.
3. Central Africa.
4. Southern Africa.
5. North Africa.
6. Europe.
7. North America.
8. South America.
9. Asia.
10. Australia and Oceania.

Every incident should be geographically identifiable through country, region, district, street and map coordinates where appropriate.

# 3\. Important system design decisions

Before writing the AI development prompt, I recommend these safeguards.

| Your original idea | Recommended implementation |
| --- | --- |
| Expose perpetrators' names and images | Store identifying evidence privately; publish only appropriately verified information |
| Evil-rate perpetrators | Use incident severity, community feedback and investigation status |
| Publicly display workplace locations | Display verified business/institution locations, not private residential addresses |
| Allow everyone to upload evidence | Require moderation, evidence handling and reporting mechanisms |
| Allow public comments | Provide moderated discussions with anti-harassment controls |
| Anonymous nickname registration | Use nicknames publicly and secure internal account identifiers |
| Expose individual perpetrators | Provide a documented complaint and right-of-response process |

This is important because a system that publicly labels someone a racist based on an unverified submission could become a tool for defamation, harassment or retaliation.

The objective should be accountability, not online vigilantism.

---

# 4\. Complete AI development prompt

The following is a master prompt you can give to an AI coding agent to build the application.

GLOBAL JUSTICE WATCH – Complete AI Software Development Specification

# PROJECT: GLOBAL JUSTICE WATCH

## 1\. ROLE AND RESPONSIBILITY

Act as a senior full-stack software architect, UI/UX designer, React.js developer, Node.js backend developer, MySQL database architect, cybersecurity engineer and software tester.

Your responsibility is to design and implement a complete, modern, responsive, multilingual global accountability and incident-reporting platform called:

GLOBAL JUSTICE WATCH

The platform will help people report, document, discuss and monitor incidents involving:

- Racism and racial discrimination.
- Ethnic discrimination.
- Bullying and harassment.
- Poor treatment and discriminatory customer service.
- Unequal access to services.
- Institutional discrimination.
- Abuse of authority.
- Unfair treatment in government and private institutions.

The system must support individuals, organisations, institutions and public-facing service providers.

Build a complete, functional application rather than a static UI demonstration.

## 2\. TECHNOLOGY STACK

### Frontend

- React.js.
- Vite.
- JavaScript.
- React Router.
- Axios.
- Tailwind CSS.
- Lucide React icons.
- Socket.IO Client.
- React Hook Form.
- Zod validation.
- i18next for internationalisation.
- Leaflet and OpenStreetMap for geographical visualisation.

### Backend

- Node.js.
- Express.js.
- JavaScript.
- MySQL.
- mysql2.
- Sequelize or another appropriate ORM.
- Socket.IO.
- Multer for media uploads.
- JWT authentication.
- Access tokens and refresh tokens.
- bcrypt for password hashing.
- Helmet.
- Express Rate Limit.
- CORS.
- Express Validator or Zod.

### Database

Use MySQL with properly structured relational tables, foreign keys, indexes and appropriate constraints.

### Media storage

Use Multer for uploading files into organised backend directories.

Organise uploads into separate directories for:

- Incident evidence.
- Supporting images.
- Videos.
- User avatars.
- Organisation logos.
- Chat attachments.

Never expose private evidence files through unrestricted public static routes.

## 3\. USER AUTHENTICATION

Users should register using:

- Nickname.
- Password.
- Optional avatar.

Do not require users to disclose their real names publicly.

Registration requirements:

1. Nicknames must be unique.
2. Passwords must be securely hashed.
3. Users can log in using nickname and password.
4. Implement access-token authentication.
5. Implement refresh-token authentication.
6. Store refresh tokens securely, preferably hashed in the database.
7. Support logout.
8. Support token revocation.
9. Implement account suspension and deletion.
10. Implement rate limiting against login abuse.

Use HTTP-only, Secure and appropriate SameSite cookies for refresh tokens.

Provide role-based access control.

### User roles

- Anonymous visitor.
- Registered user.
- Moderator.
- Investigator.
- Organisation representative.
- Administrator.
- Super administrator.

Never expose private account information to ordinary users.

## 4\. INCIDENT REPORTING MODULE

Create an attractive, comprehensive incident submission form.

Incident information should include:

### Incident classification

- Racism.
- Racial discrimination.
- Ethnic discrimination.
- Bullying.
- Harassment.
- Negligence.
- Poor customer service.
- Discriminatory refusal of service.
- Institutional discrimination.
- Abuse of authority.
- Other misconduct.

### Incident details

- Incident title.
- Detailed description.
- Date.
- Approximate time.
- Country.
- Continent.
- Region/state/province.
- District.
- City.
- Street or public location.
- Latitude.
- Longitude.
- Type of establishment.
- Supporting explanation.

### Establishment information

- Establishment name.
- Establishment category.
- Department.
- Public business address.
- Website, where available.
- Geographical coordinates.

### People or departments involved

Provide optional fields for:

- Person's name, if lawfully obtained.
- Department.
- Official position.
- Relevant organisational affiliation.
- Supporting identification evidence.

Treat personal identifying information as restricted evidence. Do not automatically publish private individuals' names, photographs, contact information or residential addresses.

### Evidence management

Allow users to submit:

- Images.
- Videos.
- Documents.
- Screenshots.
- Written statements.
- Other supporting materials.

Implement:

- File-size limits.
- MIME-type verification.
- File-signature validation.
- Malware scanning integration.
- Image metadata handling.
- Secure storage.
- Evidence access permissions.
- Upload progress indicators.

Evidence must remain private until appropriately reviewed and authorised for publication.

## 5\. INCIDENT VERIFICATION AND ACCOUNTABILITY

Create a comprehensive moderation and verification workflow.

Every incident must have a status:

- Submitted.
- Pending review.
- Under investigation.
- Additional evidence requested.
- Awaiting response.
- Verified.
- Partially verified.
- Unsubstantiated.
- Rejected.
- Resolved.
- Closed.

Allow moderators to:

- Review submissions.
- Examine evidence.
- Request additional information.
- Flag suspicious reports.
- Merge duplicate incidents.
- Record investigation notes.
- Request responses from institutions.
- Change incident statuses.
- Record decisions and explanations.

Provide an appeal mechanism for users and affected institutions.

Maintain a complete audit trail of moderation decisions.

Never automatically classify a person as guilty based on community votes.

## 6\. ESTABLISHMENT AND INSTITUTION DIRECTORY

Create a global directory of establishments.

Categories should include:

- Hotels.
- Restaurants.
- Resorts.
- Government offices.
- Private companies.
- Hospitals.
- Schools.
- Universities.
- Airports.
- Transportation companies.
- Shopping centres.
- Entertainment facilities.
- Public recreation facilities.
- Other institutions.

Each establishment should have:

- Name.
- Category.
- Country.
- Continent.
- Region.
- District.
- City.
- Street.
- Latitude.
- Longitude.
- Logo or photograph.
- Website.
- Description.
- Verification status.

Display establishment locations on interactive maps.

Provide establishment profile pages showing relevant reported incidents, their verification status and institutional responses.

Do not automatically treat an allegation against one employee as proof that the entire institution is responsible.

## 7\. PUBLIC INCIDENT LISTINGS

Build beautiful incident listing pages.

Each incident card should display:

- Incident title.
- Incident category.
- Establishment name.
- Country and city.
- Incident date.
- Incident status.
- Evidence availability indicator.
- Number of comments.
- Number of supporters.
- Number of followers.

Provide:

- Grid view.
- List view.
- Map view.
- Detailed incident view.

### Search and filtering

Allow filtering by:

- Continent.
- Country.
- Region.
- District.
- City.
- Establishment.
- Incident category.
- Incident status.
- Date range.
- Verification status.
- Popularity.
- Recently submitted.
- Most discussed.

Provide keyword searching.

Implement server-side pagination and sorting.

## 8\. COMMUNITY FEEDBACK SYSTEM

Replace unrestricted public accusations and personal attack ratings with a structured community feedback system.

Allow registered users to:

- Support an incident report.
- Confirm that they have relevant first-hand information.
- Submit additional evidence.
- Express disagreement.
- Report misleading information.
- Follow an incident.
- Share an incident.
- Submit a correction.

Display feedback statistics separately from verification results.

Never equate popularity with truth.

Do not allow users to coordinate harassment, publish private information or threaten alleged perpetrators.

## 9\. REAL-TIME DISCUSSION SYSTEM

Implement a discussion room for every incident.

Use Socket.IO for real-time messaging.

Features:

- Text messages.
- @mentions.
- Replies.
- Message editing.
- Message deletion.
- Emojis.
- Stickers.
- GIF support.
- Image attachments.
- Video attachments.
- Document attachments.
- Message timestamps.
- Read indicators.
- Typing indicators.
- Reactions.
- Message reporting.
- Moderation tools.

Implement:

- Pagination.
- Message permissions.
- Spam protection.
- Rate limiting.
- Content moderation.
- Attachment validation.

Provide threaded discussions where appropriate.

## 10\. NOTIFICATION SYSTEM

Implement real-time notifications using Socket.IO.

Notify users when:

- Someone comments on their incident.
- Someone replies to their comment.
- Someone mentions them.
- An incident they follow receives an update.
- A moderator requests additional evidence.
- An incident changes status.
- An appeal receives a response.

Create a notification centre with:

- Unread notification count.
- Mark as read.
- Mark all as read.
- Notification history.
- Notification preferences.

## 11\. USER PROFILES

Create attractive user profile pages.

Display:

- Nickname.
- Avatar.
- Registration date.
- Number of reports submitted.
- Number of reports followed.
- Number of helpful contributions.
- Public activity history.

Allow users to:

- Edit their nickname where available.
- Change avatar.
- Change password.
- Manage notifications.
- View their submissions.
- View their comments.
- Delete their account.

Do not display private account credentials or security information.

## 12\. GLOBAL MAP

Integrate Leaflet and OpenStreetMap.

Create an interactive global incident map.

Features:

- Incident markers.
- Country-level filtering.
- Continent-level filtering.
- Clustering of nearby markers.
- Marker popups.
- Establishment locations.
- Incident status indicators.
- Map/list synchronisation.

Use appropriately generalised locations when exact coordinates could expose private individuals or sensitive locations.

## 13\. MULTILINGUAL SUPPORT

Implement i18next.

Initial supported languages:

1. English.
2. Swahili.
3. Mandarin Chinese.
4. Russian.
5. Spanish.
6. French.
7. German.
8. Korean.
9. Portuguese.
10. Zulu.

Allow users to change languages through a language selector.

Translate:

- Navigation.
- Forms.
- Buttons.
- Notifications.
- Error messages.
- Incident categories.
- Filters.
- User settings.
- Administrative interfaces.

Use Unicode-compatible MySQL configuration.

Support RTL layouts if additional RTL languages are introduced.

Do not hardcode interface text inside components.

## 14\. LIGHT AND DARK MODES

Implement attractive light and dark themes.

Requirements:

- Theme toggle.
- Remember user preference.
- Persist preference locally.
- Apply themes consistently.
- Ensure sufficient colour contrast.
- Support system theme preference.

## 15\. UI/UX DESIGN

Build a modern, professional, visually attractive interface.

Design inspiration:

- Modern social platforms.
- Investigative journalism platforms.
- Community reporting platforms.
- Professional analytics dashboards.

### Main navigation

Include:

- Home.
- Explore incidents.
- Global map.
- Establishments.
- Submit report.
- Discussions.
- Notifications.
- My profile.
- About.
- Contact.

### Homepage

Include:

1. Hero section.
2. Clear explanation of the platform.
3. Report an incident button.
4. Explore incidents button.
5. Recently submitted incidents.
6. Verified incidents.
7. Geographic incident statistics.
8. Popular discussions.
9. Global map preview.
10. How the reporting process works.
11. Community guidelines.
12. Footer.

### Visual requirements

Use:

- Beautiful cards.
- Smooth animations.
- Attractive typography.
- Consistent spacing.
- Responsive navigation.
- Professional icons.
- Loading skeletons.
- Toast notifications.
- Confirmation dialogs.
- Empty-state illustrations.
- Error-state components.

Avoid cluttered interfaces.

## 16\. RESPONSIVE DESIGN

The application must work properly on:

- Desktop computers.
- Laptops.
- Tablets.
- Android smartphones.
- iPhones.

Implement:

- Mobile navigation.
- Responsive grids.
- Touch-friendly buttons.
- Adaptive forms.
- Responsive maps.
- Responsive discussion interfaces.

Use mobile-first development principles.

## 17\. ADMINISTRATION DASHBOARD

Create a comprehensive administrative dashboard.

Display:

- Total registered users.
- Total incident submissions.
- Pending reports.
- Verified incidents.
- Unsubstantiated incidents.
- Resolved incidents.
- Reports by country.
- Reports by continent.
- Reports by category.
- Reports by establishment.
- Recent activity.
- Moderation workload.

Administrative functions:

- User management.
- Role management.
- Incident management.
- Evidence review.
- Establishment management.
- Comment moderation.
- Appeal management.
- Notification management.
- Audit logs.
- System settings.
- Language management.

Use role-based permissions.

## 18\. DATABASE DESIGN

Create appropriate MySQL tables, including:

- users
- roles
- permissions
- user\_roles
- incidents
- incident\_categories
- incident\_evidence
- establishments
- establishment\_categories
- countries
- regions
- districts
- comments
- comment\_replies
- reactions
- incident\_followers
- incident\_feedback
- messages
- message\_attachments
- notifications
- refresh\_tokens
- moderation\_actions
- incident\_appeals
- institution\_responses
- reports
- audit\_logs
- translations

Define all relationships properly.

Use indexes for frequently searched columns.

Use transactions where appropriate.

Add database migrations and seed data.

## 19\. SECURITY REQUIREMENTS

Implement:

- Password hashing.
- Secure authentication.
- Refresh-token rotation.
- Role-based authorisation.
- Input validation.
- SQL injection prevention.
- XSS prevention.
- CSRF protection where applicable.
- Secure HTTP headers.
- Rate limiting.
- File upload validation.
- File access control.
- Audit logging.
- Account suspension.
- Session revocation.

Implement safeguards against:

- False accusations.
- Coordinated harassment.
- Doxxing.
- Impersonation.
- Malicious uploads.
- Spam.
- Duplicate submissions.
- Manipulated community ratings.

Provide a reporting mechanism for content that violates platform rules.

Provide privacy controls, retention policies, data export and deletion mechanisms.

Consider applicable privacy, defamation and data-protection laws in each supported jurisdiction.

## 20\. BACKEND API STRUCTURE

Organise backend routes into separate modules:

/api/auth /api/users /api/incidents /api/evidence /api/establishments /api/categories /api/comments /api/messages /api/notifications /api/feedback /api/maps /api/moderation /api/appeals /api/admin /api/reports

Use:

- Controllers.
- Services.
- Models.
- Middleware.
- Routes.
- Validators.
- Utilities.
- Configuration.

Maintain clean separation of responsibilities.

Use consistent JSON API responses and appropriate HTTP status codes.

## 21\. PROJECT DIRECTORY STRUCTURE

Create a professional monorepo structure:

global-justice-watch/

```
client/
    src/
        assets/
        components/
        layouts/
        pages/
        routes/
        hooks/
        contexts/
        services/
        api/
        sockets/
        i18n/
        locales/
        utils/
        styles/

server/
    src/
        config/
        controllers/
        services/
        models/
        routes/
        middleware/
        validators/
        sockets/
        utils/
        jobs/

    uploads/
        avatars/
        evidence/
        attachments/
        logos/

    migrations/
    seeders/

database/
    schema.sql/

docs/

.gitignore
README.md
```

Do not expose sensitive upload directories directly.

## 22\. TESTING

Implement tests for:

- User registration.
- User authentication.
- Refresh-token rotation.
- Incident submission.
- Evidence uploading.
- Incident moderation.
- Comments.
- Messaging.
- Notifications.
- Permissions.
- Search and filtering.
- Responsive interfaces.

Test common security vulnerabilities.

Ensure that unauthorised users cannot access private evidence or administrative endpoints.

## 23\. DEVELOPMENT EXECUTION STRATEGY

Develop the system in phases.

PHASE 1: Project architecture, environment setup and database design.

PHASE 2: Authentication, user management and role permissions.

PHASE 3: Incident submission and evidence management.

PHASE 4: Establishment directory and geographical mapping.

PHASE 5: Incident listings, searching and filtering.

PHASE 6: Community discussions and feedback.

PHASE 7: Socket.IO messaging and notifications.

PHASE 8: Administration and moderation dashboard.

PHASE 9: Multilingual support, light mode and dark mode.

PHASE 10: Security testing, optimisation and deployment preparation.

For every phase:

1. Explain the implementation.
2. Create the necessary files.
3. Write complete working code.
4. Explain how the components communicate.
5. Provide database migrations.
6. Provide API documentation.
7. Test the implemented functionality.
8. Fix errors before proceeding.

Do not skip previous phases or generate incomplete placeholder implementations.

## 24\. FINAL DELIVERABLES

Deliver:

- Complete React frontend.
- Complete Node.js backend.
- MySQL database schema.
- Database migrations.
- Seed data.
- Authentication system.
- Refresh-token implementation.
- Multer media upload system.
- Socket.IO real-time features.
- Multilingual interfaces.
- Light/dark themes.
- Responsive UI.
- Interactive global map.
- Administration dashboard.
- Moderation system.
- Security implementation.
- Automated tests.
- README documentation.
- Environment variable example.
- Local installation instructions.
- Production deployment instructions.

The final application must be functional, secure, maintainable and ready for further development and deployment.

IMPORTANT:

Prioritise human dignity, fairness, transparency, evidence-based reporting, freedom from harassment and accountability.

The platform must expose documented institutional misconduct without automatically declaring individuals guilty based on unverified allegations.

Build a professional global accountability platform, not a platform for online mob justice.

---

# 5\. Recommended additional features

There are several features I would strongly recommend adding beyond the original requirements.

| Feature | Purpose |
| --- | --- |
| Incident evidence verification | Helps distinguish credible reports from fabricated allegations. |
| Right of response | Gives affected individuals and institutions an opportunity to respond. |
| Institutional response | Allows hotels, restaurants and government offices to explain their actions. |
| Incident timelines | Tracks what happened from submission to resolution. |
| Anonymous whistleblowing | Protects people reporting misconduct. |
| Duplicate incident detection | Prevents multiple submissions from artificially inflating statistics. |
| Appeals | Allows users to challenge moderation decisions. |
| Transparency reports | Publishes statistics about reported and resolved incidents. |
| Community guidelines | Prevents racism, threats and harassment within the platform itself. |
| Evidence access controls | Protects witnesses, victims and other identifiable individuals. |

# 6\. Suggested application interface

I recommend the following main navigation:

text

```text
GLOBAL JUSTICE WATCH
────────────────────────────────────────

HOME

EXPLORE
   ├── All Incidents
   ├── Verified Incidents
   ├── Under Investigation
   ├── Resolved Incidents
   └── Global Map

REPORT
   ├── Report Racism
   ├── Report Discrimination
   ├── Report Bullying
   ├── Report Poor Treatment
   └── Report Institutional Abuse

DIRECTORY
   ├── Hotels
   ├── Restaurants
   ├── Government Offices
   ├── Private Institutions
   └── Other Establishments

COMMUNITY
   ├── Discussions
   ├── Trending Incidents
   └── Recent Activities

MY ACCOUNT
   ├── My Reports
   ├── My Discussions
   ├── Notifications
   └── Settings

ADMINISTRATION
   ├── Dashboard
   ├── Incident Verification
   ├── User Management
   ├── Establishment Management
   ├── Appeals
   └── Analytics
```

# 7\. My most important recommendations

There are five decisions that could determine whether this platform becomes genuinely useful or becomes problematic.

**1\. Make evidence more important than popularity.**

An incident with 10 credible pieces of evidence should not automatically be considered less important than an incident with 10,000 supporters.

**2\. Separate individual misconduct from institutional responsibility.**

For example, if a restaurant employee mistreats a Black customer, the platform should investigate the employee's conduct and whether management tolerated, encouraged or addressed it.

**3\. Introduce a transparent investigation process.**

Users should be able to see whether an allegation is pending, verified, disputed, resolved or unsubstantiated.

**4\. Protect whistleblowers.**

People should be able to report discrimination without publicly exposing their identities. Also protect witnesses and victims whose identities appear in uploaded evidence.

**5\. Make the platform genuinely global.**

Avoid making the system exclusively about Black people experiencing discrimination in Africa or elsewhere. Its reporting framework should protect everyone against racial and ethnic discrimination, regardless of nationality, location or skin colour.

---

## 8\. Recommended development approach

I would use this combination:

| Component | Technology |
| --- | --- |
| Frontend | React.js + Vite |
| Styling | Tailwind CSS |
| Backend | Node.js + Express.js |
| Database | MySQL |
| ORM | Sequelize |
| Real-time communication | Socket.IO |
| Authentication | JWT + Refresh Tokens |
| Media uploads | Multer |
| Maps | Leaflet + OpenStreetMap |
| Internationalisation | i18next |
| Icons | Lucide React |
| API testing | Postman |
| Version control | Git + GitHub |

**One final architectural recommendation:** Build this as a modular monolithic application initially rather than jumping into microservices. It will be easier to develop, debug, deploy and maintain. You can separate services as the platform grows.

The ultimate vision should be:

**A global, evidence-driven accountability platform where people can safely report discrimination, institutions can be held accountable, investigations can be monitored, and documented misconduct cannot simply disappear without explanation.**