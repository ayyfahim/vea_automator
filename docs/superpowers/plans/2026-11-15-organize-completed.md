# Organize Completed Batches Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [x]`) syntax for tracking.

**Goal:** Move finished batches into new or existing projects without losing download history.
**Architecture:** Native userscript UI, history-based grouping, persistent transfer journal, existing move endpoint. Inline execution follows the user's approval to implement and publish the workflow.
**Tech Stack:** Vanilla JavaScript userscript, localStorage, node:test, Chromium smoke tests.
**Spec:** docs/superpowers/specs/2026-11-15-organize-completed-design.md

## Global Constraints
- Version 0.9.11; no new runtime dependency.
- Preserve prompts, output order, and download history.
- Preview before moving; show progress and retry failures.

## Review Focus
- Partial server failure must leave recoverable transfer progress.
- Reload must reuse the destination and skip recorded successful operations.
- Legacy history without run IDs must remain discoverable.
- Background follow-up must not move archived videos back.
- Missing IDs and conflicting history must block unsafe movement.

### Task 1: Transfer engine and regression tests
**Files:** videoexpress-manager.user.js, tests/organize-project.test.js
**Interfaces:** getCompletedBatches(), moveProjectEntry(entry, destination), runProjectTransfer().
- [x] Write failing tests for grouping legacy/run history, partial failures and retry, history preservation and collisions.
- [x] Run node --test tests/organize-project.test.js and confirm failure.
- [x] Implement grouping, persistent journal, guarded transfer, and saved-run destination tracking.
- [x] Run regression tests and syntax check.

### Task 2: Organizer UI and verification
**Files:** videoexpress-manager.user.js, docs/batch-sessions.md, tests/organize-project-browser.cjs
**Interfaces:** renderProjectOrganizer(), openProjectOrganizer(), startProjectTransfer().
- [x] Add inline review with source batch, samples, download counts, new/existing destination, progress, and retry.
- [x] Verify in headless Chromium with mocked endpoints: migration, reload, retry, and downloads remain scoped correctly.
- [x] Run complete node test suite, syntax check, diff check; review final diff.
- [x] Bump version, document workflow, commit and push to main.
