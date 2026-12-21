import Base from './base.js'

/** The Cases list, used only to count the cases linked to a client (MTQA-6758 step 5). */
class CasesList extends Base {
    get searchBox() { return $('input[placeholder="Search Cases..."]') }

    async open() {
        await super.open('/cases')
        await this.searchBox.waitForDisplayed()
    }

    /** Number of cases whose "Retained By" client is exactly `clientName`. */
    async countCasesRetainedBy(clientName) {
        await this.open()
        await this.searchBox.setValue(clientName)
        await browser.waitUntil(async () => {
            const before = await this.#getRetainedByNames()
            await browser.pause(1000)
            return JSON.stringify(before) === JSON.stringify(await this.#getRetainedByNames())
        }, { timeoutMsg: 'The cases list kept changing.' })
        return (await this.#getRetainedByNames()).filter((name) => name === clientName).length
    }

    async #getRetainedByNames() {
        return browser.execute(() =>
            [...document.querySelectorAll('[role="row"]')]
                .slice(1)
                .map((row) => {
                    const cell = row.querySelectorAll('[role="gridcell"]')[2]
                    return cell ? cell.innerText.trim().split('\n').pop().trim() : ''
                }))
    }
}

export default new CasesList()
