"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.BulkJobStatus = exports.LeaveStatus = exports.LeaveType = exports.PostStatus = exports.CandidateSource = exports.TestStatus = exports.OfferStatus = exports.InterviewStatus = exports.InterviewFormat = exports.ApplicationStatus = exports.JobStatus = exports.UserRole = void 0;
var UserRole;
(function (UserRole) {
    UserRole["ADMIN"] = "ADMIN";
    UserRole["HR"] = "HR";
    UserRole["INTERVIEWER"] = "INTERVIEWER";
    UserRole["EMPLOYEE"] = "EMPLOYEE";
})(UserRole || (exports.UserRole = UserRole = {}));
var JobStatus;
(function (JobStatus) {
    JobStatus["DRAFT"] = "DRAFT";
    JobStatus["OPEN"] = "OPEN";
    JobStatus["CLOSED"] = "CLOSED";
})(JobStatus || (exports.JobStatus = JobStatus = {}));
var ApplicationStatus;
(function (ApplicationStatus) {
    ApplicationStatus["NEW"] = "NEW";
    ApplicationStatus["SCREENING"] = "SCREENING";
    ApplicationStatus["REVIEWING"] = "REVIEWING";
    ApplicationStatus["INTERVIEW"] = "INTERVIEW";
    ApplicationStatus["OFFER"] = "OFFER";
    ApplicationStatus["HIRED"] = "HIRED";
    ApplicationStatus["REJECTED"] = "REJECTED";
})(ApplicationStatus || (exports.ApplicationStatus = ApplicationStatus = {}));
var InterviewFormat;
(function (InterviewFormat) {
    InterviewFormat["ONLINE"] = "ONLINE";
    InterviewFormat["OFFLINE"] = "OFFLINE";
})(InterviewFormat || (exports.InterviewFormat = InterviewFormat = {}));
var InterviewStatus;
(function (InterviewStatus) {
    InterviewStatus["SCHEDULED"] = "SCHEDULED";
    InterviewStatus["COMPLETED"] = "COMPLETED";
    InterviewStatus["CANCELLED"] = "CANCELLED";
})(InterviewStatus || (exports.InterviewStatus = InterviewStatus = {}));
var OfferStatus;
(function (OfferStatus) {
    OfferStatus["PENDING"] = "PENDING";
    OfferStatus["ACCEPTED"] = "ACCEPTED";
    OfferStatus["REJECTED"] = "REJECTED";
})(OfferStatus || (exports.OfferStatus = OfferStatus = {}));
var TestStatus;
(function (TestStatus) {
    TestStatus["NOT_STARTED"] = "NOT_STARTED";
    TestStatus["IN_PROGRESS"] = "IN_PROGRESS";
    TestStatus["COMPLETED"] = "COMPLETED";
})(TestStatus || (exports.TestStatus = TestStatus = {}));
var CandidateSource;
(function (CandidateSource) {
    CandidateSource["FACEBOOK"] = "FACEBOOK";
    CandidateSource["LINKEDIN"] = "LINKEDIN";
    CandidateSource["DIRECT"] = "DIRECT";
    CandidateSource["OTHER"] = "OTHER";
})(CandidateSource || (exports.CandidateSource = CandidateSource = {}));
var PostStatus;
(function (PostStatus) {
    PostStatus["DRAFT"] = "DRAFT";
    PostStatus["PUBLISHED"] = "PUBLISHED";
    PostStatus["ARCHIVED"] = "ARCHIVED";
})(PostStatus || (exports.PostStatus = PostStatus = {}));
var LeaveType;
(function (LeaveType) {
    LeaveType["ANNUAL"] = "ANNUAL";
    LeaveType["SICK"] = "SICK";
    LeaveType["UNPAID"] = "UNPAID";
})(LeaveType || (exports.LeaveType = LeaveType = {}));
var LeaveStatus;
(function (LeaveStatus) {
    LeaveStatus["PENDING"] = "PENDING";
    LeaveStatus["APPROVED"] = "APPROVED";
    LeaveStatus["REJECTED"] = "REJECTED";
})(LeaveStatus || (exports.LeaveStatus = LeaveStatus = {}));
var BulkJobStatus;
(function (BulkJobStatus) {
    BulkJobStatus["PENDING"] = "PENDING";
    BulkJobStatus["PROCESSING"] = "PROCESSING";
    BulkJobStatus["DONE"] = "DONE";
    BulkJobStatus["FAILED"] = "FAILED";
})(BulkJobStatus || (exports.BulkJobStatus = BulkJobStatus = {}));
//# sourceMappingURL=index.js.map