// All Qalam selectors live here (AGENTS.md). Each one comes from a saved page in samples/clean/, never a guess.

// /student/attendance: one link per course. The ids change every term, so they are read, never hard-coded.
export const ATTENDANCE_PATH = "/student/course/attendance/";
export const COURSE_LINK = `a[href^="${ATTENDANCE_PATH}"]`;

// /student/course/attendance/{id}: the tab names (Lecture, Lab) and their sections, in the same order.
// The page header has another ul.uk-tab (Notifications, Alerts), so match the one connected to #tabs_anim1.
export const SECTION_TABS = 'ul.uk-tab[data-uk-tab*="#tabs_anim1"] > li';
export const SECTION_PANELS = "ul#tabs_anim1 > li";

// Inside a section: rows of <b>label :</b><span>value</span>.
export const SUMMARY_ITEM = "ul.hierarchical_slide17 > li";
export const SUMMARY_COURSE = "Course";
export const SUMMARY_HELD = "Number of classes Conducted";
export const SUMMARY_ATTENDED = "Number of classes Attended";

// Qalam answers with its login page when the sign-in has expired.
export const LOGIN_FORM = 'form[action="/web/login"]';

// /student/course/gradebook/{id}: the same tabs and sections as attendance. Each tab reads
// "Machine Learning (CS-471-Fall-26-...-Lab)": the section is the last part of the code.
export const GRADEBOOK_PATH = "/student/course/gradebook/";
export const GRADE_ROW = "table.table_tree > tbody > tr"; // a table-parent-row per assessment type, then its table-child-row marks (the first holds <th> headings)
export const GRADE_TYPE_ROW = "table-parent-row";
export const GRADE_WEIGHT = ".uk-badge"; // "10.0 %" inside the type row's link

// /student/invoices: one row per invoice. Columns are found by their heading, never by position.
export const FEES_PATH = "/student/invoices";
export const FEE_TABLE = "table.table_check";
export const FEE_COLUMNS = { due: "Due Date", term: "Term", kind: "Challan Type", amount: "Payable Amount", status: "Status", paid: "Paid Date" };

// /student/class/schedule: one group per weekday, one link per class with data-start and data-end.
// Inside each link, in order: teacher, course, course code, "Room ( Lecture )".
export const TIMETABLE_PATH = "/student/class/schedule";
export const TIMETABLE_DAY = ".cd-schedule__events li.cd-schedule__group";
export const TIMETABLE_DAY_NAME = ".cd-schedule__top-info span";
export const TIMETABLE_CLASS = "li.cd-schedule__event > a";
export const TIMETABLE_FIELD = ".cd-schedule__name";

// /student/notifications: one card per notice. The date sits in the heading, before the bold title.
export const NOTICES_PATH = "/student/notifications";
export const NOTICE_DATE = "h4 > .uk-comment-meta";
export const NOTICE_CARD = ".md-card-content";
export const NOTICE_BODY = "h4 + .uk-text-left";
