/** Base class with helpers shared by every page object. */
export default class Base {
    async open(path = '/') {
        await browser.url(path)
    }

    /** Find an element by its data-testid. */
    byTestId(id) {
        return $(`[data-testid="${id}"]`)
    }

    /**
     * Replace a field's text with real keystrokes. WebdriverIO's setValue('') does not trigger the app's
     * validation (clearing Name never disabled Create), so select-all + Backspace is used to clear.
     * Does nothing when `value` is undefined, so callers can pass partial data.
     */
    async setValue(element, value) {
        if (value === undefined) return
        const el = await element
        await el.waitForDisplayed()
        // Keystrokes sent while a modal is still animating in can be lost, so retype until the field shows the value.
        // Fields with a length limit cut long text off, so a shorter value that is the start of `value` and comes out
        // the same length on two attempts in a row is accepted as that limit.
        let previousLength = -1
        await browser.waitUntil(async () => {
            await el.click()
            await browser.keys(['Control', 'a'])
            await browser.keys('Backspace')
            if (value !== '') await browser.keys(value)
            const actual = await el.getValue()
            if (actual === value) return true
            const cutOff = actual.length > 0 && value.startsWith(actual) && actual.length === previousLength
            previousLength = actual.length
            return cutOff
        }, { timeoutMsg: `Could not type "${value.slice(0, 30)}" into the field.`, interval: 200 })
    }

    /** Move focus out of the current field (some validation only runs on blur). */
    async leaveField() {
        await browser.keys('Tab')
    }

    /** Visible validation messages (Fluent field messages and role=alert), optionally inside one container. */
    async getValidationMessages(scopeSelector = 'body') {
        return browser.execute(
            (scope) => [...new Set(
                [...document.querySelector(scope).querySelectorAll('[class*="validationMessage"], [role="alert"]')]
                    .map((e) => e.innerText.trim())
                    .filter(Boolean),
            )],
            scopeSelector,
        )
    }

    /** True when a JavaScript alert is open (script-like text must never run). */
    async isScriptAlertOpen() {
        return browser.isAlertOpen()
    }

    /** Escape a value for use inside a double-quoted CSS attribute selector. */
    cssEscape(value) {
        return String(value).replace(/\\/g, '\\\\').replace(/"/g, '\\"')
    }

    digitsOf(text) {
        return String(text).replace(/\D/g, '')
    }

    /** True when `values` are in order according to `compare`, ascending or descending. Ties are allowed. */
    isOrdered(values, compare, direction) {
        const sign = direction === 'ascending' ? 1 : -1
        return values.every((value, i) => i === 0 || sign * compare(values[i - 1], value) <= 0)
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
