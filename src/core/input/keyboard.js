
/* Listens to native keyboard events,
   propagates to all overlays through Grid */

export default class Keyboard {

    constructor(updId, events) {
        this._keydown = this.keydown.bind(this)
        this._keyup = this.keyup.bind(this)
        this._keypress = this.keypress.bind(this)
        window.addEventListener('keydown', this._keydown)
        window.addEventListener('keyup', this._keyup)
        window.addEventListener('keypress', this._keypress)
        this.events = events
        this.updId = updId
    }

    off() {
        window.removeEventListener('keydown', this._keydown)
        window.removeEventListener('keyup', this._keyup)
        window.removeEventListener('keypress', this._keypress)
    }

    isEditableTarget(event) {
        const t = event && event.target
        if (!t) return false
        const tag = (t.tagName || '').toUpperCase()
        if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return true
        return t.isContentEditable === true
    }

    keydown(event) {
        // Don't trigger drawing shortcuts (Delete/Backspace, etc.)
        // while the user is typing in a text field
        if (this.isEditableTarget(event)) return
        this.events.emitSpec(this.updId, 'propagate', {
            name: 'keydown',
            event: event
        })
    }

    keyup(event) {
        if (this.isEditableTarget(event)) return
        this.events.emitSpec(this.updId, 'propagate', {
            name: 'keyup',
            event: event
        })
    }

    keypress(event) {
        if (this.isEditableTarget(event)) return
        this.events.emitSpec(this.updId, 'propagate', {
            name: 'keypress',
            event: event
        })
    }
}
