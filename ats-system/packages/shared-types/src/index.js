"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.CandidateSource = exports.TestStatus = exports.OfferStatus = exports.InterviewStatus = exports.InterviewFormat = exports.ApplicationStatus = exports.JobStatus = exports.UserRole = void 0;
var UserRole;
(function (UserRole) {
    UserRole["ADMIN"] = "ADMIN";
    UserRole["HR"] = "HR";
    UserRole["INTERVIEWER"] = "INTERVIEWER";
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
    ApplicationStatus["REVIEWING"] = "REVIEWING";
    ApplicationStatus["INTERVIEW"] = "INTERVIEW";
    ApplicationStatus["OFFER"] = "OFFER";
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
//# sourceMappingURL=index.js.map