/**
 * eventRecorder.js
 *
 * Records execution events to MongoDB in strict chronological sequence.
 * Ensures API keys and sensitive values are redacted.
 */

import { v4 as uuid } from 'uuid'
import ExecutionEvent from '../models/ExecutionEvent.js'
import { redact } from '../utils/redact.js'

export class EventRecorder {
  constructor(runId, startTime = Date.now()) {
    this.runId = runId
    this.startTime = startTime
    this.sequence = 0
    this.events = []
  }

  /**
   * Record a lifecycle event
   */
  record({
    type,
    title,
    label = null,
    meta = null,
    detail = null,
    format = 'text',
    flag = false,
    flagNote = null,
    durationMs = null,
  }) {
    const atMs = Date.now() - this.startTime
    const sanitizedDetail =
      detail && typeof detail === 'object'
        ? JSON.stringify(redact(detail), null, 2)
        : typeof detail === 'string'
          ? detail
          : null

    const event = {
      runId: this.runId,
      eventId: `${this.runId}-${this.sequence}-${uuid().slice(0, 8)}`,
      sequence: this.sequence++,
      type,
      timestamp: new Date(),
      atMs,
      title: title || type,
      label,
      meta,
      detail: sanitizedDetail,
      format,
      flag,
      flagNote,
      durationMs,
    }

    this.events.push(event)
    return event
  }

  /**
   * Persist all collected events into MongoDB in sequence
   */
  async persist() {
    if (this.events.length === 0) return []
    const saved = await ExecutionEvent.insertMany(this.events)
    return saved
  }

  /**
   * Return array of timeline steps formatted for frontend rendering
   */
  getTimeline() {
    return this.events.map((e) => ({
      id: e.eventId,
      sequence: e.sequence,
      type: e.type,
      title: e.title,
      label: e.label,
      meta: e.meta,
      detail: e.detail,
      format: e.format,
      flag: e.flag,
      flagNote: e.flagNote,
      atMs: e.atMs,
      durationMs: e.durationMs,
    }))
  }
}

