# Project

Automated WebdriverIO tests for the **Clients / 3rd Parties** page of theCaseWork (https://app.thecasework.com/account/clientsParties, reached through **Clients** in the left navigation). The source of truth is the Jira test cases (project `MTQA`, issue type Test Case). This section is a summary of the test plan, and each test case below points to its Jira issue.

- Environment: desktop Chrome, light mode, account **MTECH QA - Growth**. Log in with credentials from environment variables (`THECASEWORK_USER`, `THECASEWORK_PASSWORD`). Never write credentials into specs, page objects, or this file.
- Jira site: `mtechqa.atlassian.net`. Issue URL pattern: `https://mtechqa.atlassian.net/browse/<KEY>`.
- Components under test (four): the Clients / 3rd Parties table, the Create New Client / 3rd Party modal, the Edit Client view, and the Add Contact modal.
- Use soft assertions where the app contradicts Jira.
- Keep logic (e.g. conditionals, loops, variables) out of specs. Add these to the page objects when needed.

## Using the Jira test cases

Before writing or changing a spec for a test case, fetch its Jira issue with the Atlassian MCP `getJiraIssue` tool (`cloudId`: `mtechqa.atlassian.net`, `issueIdOrKey`: the key from the tables below, `view`: `evidence`). The fields to read:

| Jira field | Field id | Use |
| --- | --- | --- |
| Summary | `summary` | Test title, format `[theCaseWork] Component––Behavior` |
| Description | `description` | What the test covers (same text as the summaries below) |
| Preconditions | `customfield_10371` | Setup and test data the test needs before step 1 |
| Test Steps | `customfield_10055` | Numbered actions, in order |
| Expected Test Step Results | `customfield_10056` | Numbered results, matched to the steps by number |

Rules for turning a test case into a spec:

- Expected result N belongs to step N. Put an assertion for every numbered result.
- Jira overrides this summary when they differ. If the two disagree, or the Jira steps look wrong, tell the user instead of silently changing either.
- Name each test with its Jira key so results map back to Jira, for example `it('MTQA-6758: default display and columns', async () => { ... })`. Group tests with `describe` by component, and use one spec file per component: `test/specs/clients-table.js`, `create-client-modal.js`, `edit-client-view.js`, `add-contact-modal.js`. Put selectors and actions in page objects under `test/pageobjects/`, one per component.
- Several expected results say "accepted or limited consistently", "flagged or handled consistently", or "as designed". Those behaviors were not confirmed when the cases were written. Explore the real behavior with the `wdio-mcp` MCP server, assert what the app actually does, and list each such result in your final message so the user can confirm it or update Jira. Do not guess a message text or a limit.
- Read the Jira steps for test data. Do not hard-code client names that exist in the shared account.

## Test data and safety

- The account is shared and holds real-looking data. Create every record a test modifies or deletes yourself, with a name that starts with `QA ` (for example `QA Bulk 1`), and delete it again in an `after` hook. Only delete records whose names start with `QA `.
- Tests that delete clients (MTQA-6762, MTQA-6763, MTQA-6759) and tests that remove contacts (MTQA-6771) must never select or confirm deletion of a client you did not create. For the "client with active cases" step in MTQA-6763, open the delete prompt and cancel it.
- Tests are independent: each one creates its own data and does not rely on another test having run.
- Tests that expect many rows or specific existing clients (MTQA-6758, MTQA-6759, MTQA-6760, MTQA-6761) read the preconditions in Jira. If the data is missing, create it with the `QA ` prefix, or report that the test cannot run.

## Observed accessible names (selector hints)

Seen in the live app. Use them with `$('aria/...')`, and confirm with `wdio-mcp` before relying on them.

- Table page: textbox with placeholder `Search Clients/3rd Parties...`; buttons `Create`, `Import`, `Admin Actions`; column header buttons `Name`, `Address`, `Active Case Count`; checkboxes `Select all rows` and `Select case` (one per row); row menu button `More items` (menu items `Edit`, `Delete`).
- Create New Client / 3rd Party modal: fields `Name` (required), `Address`, `Address 2`, `City`, `State`, `Zip`, `Url`, a phone type dropdown and `Enter Phone Number`, an `Add Phone` button, and the buttons `Create` and `Cancel`.
- Edit view: heading `Edit - <client name>`, breadcrumb `Clients/Parties`, tabs `Info` and `Credits`, field `Party Name`, and in the Contacts panel an `Add Contact` button with a remove (X) button on each contact card.
- Add Contact modal: dialog `Add Contact`, switch `Create New Contact`, fields `Name`, `Title`, `Email`, `Address`, `Address 2`, `City`, `State`, `Zip`, `Enter Phone Number`, and the buttons `Add Phone`, `Add New Contact`, and `Cancel`. The message `Name is a required field.` shows under Name while it is empty.

## Test cases

### Clients / 3rd Parties table

| # | Jira | Test case |
| --- | --- | --- |
| 1 | [MTQA-6758](https://mtechqa.atlassian.net/browse/MTQA-6758) | Clients Table––Default Display and Columns |
| 2 | [MTQA-6759](https://mtechqa.atlassian.net/browse/MTQA-6759) | Clients Table––Sort by Name Column |
| 3 | [MTQA-6760](https://mtechqa.atlassian.net/browse/MTQA-6760) | Clients Table––Sort by Address and Active Case Count Columns |
| 4 | [MTQA-6761](https://mtechqa.atlassian.net/browse/MTQA-6761) | Clients Table––Search |
| 5 | [MTQA-6762](https://mtechqa.atlassian.net/browse/MTQA-6762) | Clients Table––Row Selection and Bulk Delete |
| 6 | [MTQA-6763](https://mtechqa.atlassian.net/browse/MTQA-6763) | Clients Table––Row Menu Edit and Delete |

- **MTQA-6758:** The page lists every client and 3rd party with a select-all checkbox, a row checkbox, a colored initials avatar beside the name, the address on up to three lines (Address, Address 2, City, State Zip), the Active Case Count, and a row menu. Clients with no address show an empty Address cell, the count matches the number of active cases linked to that client, and the Search box and the Create, Import, and Admin Actions buttons appear above the table. With many rows, the table scrolls inside its card and the header stays visible.
- **MTQA-6759:** Selecting the Name header sorts the rows and shows a direction arrow, and selecting it again reverses the order. The ordering is checked against blank names, names that start with special characters or digits, and mixed upper and lowercase names, and the sort is stable when two rows share a name. Searching or deleting a row while a sort is active keeps the sort applied.
- **MTQA-6760:** Sorting by Address groups the empty addresses together and orders the rest consistently in both directions. Sorting by Active Case Count orders the values numerically (2 before 10, not after), and selecting a different header moves the sort arrow so that only one column is sorted at a time.
- **MTQA-6761:** Typing in the Search box filters the table to matching clients, and the match is checked for partial text, different letter case, leading and trailing spaces, and special characters. A search with no matches shows an empty-state message, and the clear (X) button restores the full list. Search keeps working with an active sort, and the information icon next to the box explains which fields are searched.
- **MTQA-6762:** Selecting a row checkbox highlights the row and shows the bulk Delete toolbar, the select-all checkbox selects every row, and clearing the selection hides the toolbar. Canceling the delete prompt leaves every selected record in place, while confirming removes exactly the selected clients and updates the table. This case uses clients created for testing only.
- **MTQA-6763:** The row menu offers Edit and Delete for each client. Edit opens the Edit view for that client, and Delete asks before removing that single row, so canceling keeps the client and confirming removes it. Other rows are unaffected. User must confirm before deleting clients with active cases.

### Create New Client / 3rd Party modal

| # | Jira | Test case |
| --- | --- | --- |
| 7 | [MTQA-6764](https://mtechqa.atlassian.net/browse/MTQA-6764) | Create Client Modal––Default State and Name Field |
| 8 | [MTQA-6765](https://mtechqa.atlassian.net/browse/MTQA-6765) | Create Client Modal––Address and URL Fields |
| 9 | [MTQA-6766](https://mtechqa.atlassian.net/browse/MTQA-6766) | Create Client Modal––Phone Numbers |
| 10 | [MTQA-6767](https://mtechqa.atlassian.net/browse/MTQA-6767) | Create Client Modal––Create and Cancel Outcomes |

- **MTQA-6764:** The Create button opens the modal with every field empty, Name marked as required, an Add Phone button, a Cancel button, and the Create button disabled. Entering a name enables Create, and clearing it or entering only spaces disables it again. Names with special characters, accented characters, very long text, and script-like text such as HTML tags are accepted as plain text and never executed. A warning appears when Name matches an existing client/3rd party.
- **MTQA-6765:** Address, Address 2, City, State, and Zip accept typed values and keep them while other fields change. Zip and State are checked for letters, symbols, and over-length input, and URL accepts a valid address with https and rejects text that is not a web address, with the message cleared once it is corrected. Leaving the optional fields blank never blocks Create.
- **MTQA-6766:** The type drop-down lists the available phone types, and Add Phone adds another type and number row that can be removed again. Valid numbers in common formats are accepted, and letters, too few digits, and over-length numbers are rejected. Combinations of a type without a number and a number without a type are checked, and several numbers can be saved on one client.
- **MTQA-6767:** Creating with only a Name adds the client to the table with an initials avatar, an empty address, and zero active cases. Creating with every field filled shows the full address in the table and every saved value in the Edit view, and the modal closes after each create. Cancel closes the modal without adding a client, and opening it again shows an empty form with Create disabled.

### Edit Client / 3rd Party view

| # | Jira | Test case |
| --- | --- | --- |
| 11 | [MTQA-6768](https://mtechqa.atlassian.net/browse/MTQA-6768) | Edit Client View––Opening and Prefilled Data |
| 12 | [MTQA-6769](https://mtechqa.atlassian.net/browse/MTQA-6769) | Edit Client View––Update and Save Client Details |
| 13 | [MTQA-6770](https://mtechqa.atlassian.net/browse/MTQA-6770) | Edit Client View––Field Validation |
| 14 | [MTQA-6771](https://mtechqa.atlassian.net/browse/MTQA-6771) | Edit Client View––Remove a Contact |

- **MTQA-6768:** Choosing Edit from the row menu opens the Edit view with the breadcrumb Clients/Parties, then the client name, the heading Edit followed by the client name, and the Info and Credits tabs. The summary card and every field (Party Name, URL, Address, Address 2, City, State, Zip, and the phone type and number) match the saved record, and the Contacts panel lists the client's contacts. The Clients/Parties breadcrumb returns to the table.
- **MTQA-6769:** Changing the name, URL, address fields, and phone number and saving updates the summary card, the table row, and the record after a page reload. Adding and removing a phone number is checked, and leaving the view with unsaved changes is checked for the expected behavior. Only the edited client changes, and its contacts and case count stay the same.
- **MTQA-6770:** Clearing Party Name blocks saving and shows a required-field message. An invalid URL, an invalid phone number, over-length text, and special-character or script-like text are checked, and corrected values clear their messages and allow saving. A failed validation does not change the saved record.
- **MTQA-6771:** Each contact card shows its name, title, email, and phone with a remove (X) control. Removing a contact takes it off the Contacts panel, leaves the other contacts unchanged, and stays removed after a reload. The remove prompt is checked for cancel and confirm, and the client itself is not deleted.

### Add Contact modal

| # | Jira | Test case |
| --- | --- | --- |
| 15 | [MTQA-6772](https://mtechqa.atlassian.net/browse/MTQA-6772) | Add Contact Modal––Default State and Name Field |
| 16 | [MTQA-6773](https://mtechqa.atlassian.net/browse/MTQA-6773) | Add Contact Modal––Title, Email, and Address Fields |
| 17 | [MTQA-6774](https://mtechqa.atlassian.net/browse/MTQA-6774) | Add Contact Modal––Phone Numbers |
| 18 | [MTQA-6775](https://mtechqa.atlassian.net/browse/MTQA-6775) | Add Contact Modal––Create New Contact Toggle |
| 19 | [MTQA-6776](https://mtechqa.atlassian.net/browse/MTQA-6776) | Add Contact Modal––Add and Cancel Outcomes |

- **MTQA-6772:** The Add Contact button on the Edit view opens a modal with the Create New Contact toggle on, empty Name, Title, Email, address, and phone fields, the message "Name is a required field." under Name, the Add New Contact button disabled, and Cancel enabled. Entering a name clears the message and enables Add New Contact, and clearing it or entering only spaces brings the message and the disabled button back. Long names, special characters, and script-like text are accepted as plain text.
- **MTQA-6773:** Title, Address, Address 2, City, State, and Zip accept typed values and keep them. Email accepts valid addresses and rejects text without an @ sign or a domain, with the message cleared once it is corrected. Over-length values and special characters are checked, and optional fields left blank do not block Add New Contact.
- **MTQA-6774:** The type drop-down lists the available phone types, and Add Phone adds more type and number rows that can be removed. Valid numbers in common formats are accepted, and letters, too few digits, and over-length numbers are rejected. Mismatched type and number combinations are checked, and several numbers can be saved on one contact.
- **MTQA-6775:** Turning the Create New Contact toggle off changes the form from creating a contact to the alternative shown, and turning it back on restores the create form. Values typed before toggling are kept, and the primary button follows the same enabled and disabled rules in each mode. With the toggle off, choosing an existing contact and adding it works as expected and does not create a duplicate.
- **MTQA-6776:** Adding a contact with only a Name closes the modal and shows a new card in the Contacts panel with an initials avatar and the name. Adding one with every field filled shows the title, email, and phone on the card and keeps the values after a reload. Cancel closes the modal without adding a card, and opening it again shows an empty form with Add New Contact disabled.

## WebdriverIO v10

- Docs: https://webdriver.io/llms.txt - fetch the relevant page as Markdown (append `.md`) before using an API you are not sure about. Do not use APIs from WebdriverIO v8 or older.
- Config: `wdio.conf.js`. Specs: `test/specs/**/*.js`. Page objects: `test/pageobjects/`.
- Run all tests: `npx wdio run wdio.conf.js`
- Run a single spec: `npx wdio run --spec test/specs/example.js`
- Tests are async: always `await` commands, e.g. `await $('button').click()`. Never use the removed sync mode.
- Prefer user-facing selectors: accessibility name or text (`$('aria/Submit')`, `$('button=Submit')`), then `data-testid`. Avoid XPath and generated CSS classes.
- Rely on auto-waiting and `expect-webdriverio` matchers (`await expect($('h1')).toHaveText('Welcome')`) instead of `browser.pause()`.
- To explore the app or verify a selector, use the `wdio-mcp` MCP server.
- To drive the app from the shell, follow `.agents/skills/wdio-session/SKILL.md` (`npx wdio session`).
- When a test fails, read the DevTools trace in `test-results/` (see `transcript.md`) before changing code.

