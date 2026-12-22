# Spec Delta

## Purpose

Protects shared academic entities (courses and classes) from unauthorized modification by students, ensuring GPA and CPA calculation integrity across all enrollments.

## ADDED Requirements

### Requirement: Shared class configuration protection
The system SHALL prevent students from modifying shared class attributes such as process grading weights (`trongso_qt`), credits, or course definitions.

#### Scenario: Student attempts to modify class settings
- **WHEN** a student sends a request to modify a shared class or course
- **THEN** the system rejects the request with an authorization or forbidden error and does not update shared attributes

### Requirement: Role-based access control for shared definitions
The system SHALL ensure that only administrators and authorized lecturers can create, update, or delete shared courses (`hoc_phan`) and classes (`lop_hoc`).

#### Scenario: Administrator updates a shared class
- **WHEN** an administrator requests an update to a shared class
- **THEN** the system updates the shared class successfully without affecting unrelated student data improperly
