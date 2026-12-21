/** Base class with helpers shared by every page object. */
export default class Base {
    async open(path = '/') {
        await browser.url(path)
    }

    /** Find an element by its data-testid. */
    byTestId(id) {
        return $(`[data-testid="${id}"]`)
    }

    /** Fill a field only when a value is given, so callers can pass partial data. */
    async setValue(element, value) {
        if (value === undefined) return
        const el = await element
        await el.waitForDisplayed()
        await el.setValue(value)
    }

    /** Escape a value for use inside a double-quoted CSS attribute selector. */
    cssEscape(value) {
        return String(value).replace(/\\/g, '\\\\').replace(/"/g, '\\"')
    }

    /** Guard for destructive helpers: only records created by the tests may be deleted. */
    assertQaName(name) {
        if (typeof name !== 'string' || !name.startsWith('QA ')) {
            throw new Error(`Refusing to delete "${name}": only records whose names start with "QA " may be deleted.`)
        }
    }

    // The same confirmation dialog ("Yes" / "No") is used for deleting clients and removing contacts.
    get confirmYes() { return this.byTestId('confirmation-dialog-confirm-button') }
    get confirmNo() { return this.byTestId('confirmation-dialog-cancel-button') }
    get confirmDialog() { return $('[role="dialog"]') }
}
