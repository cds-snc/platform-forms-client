# Announce

Live regions work best when they’re already in the DOM before a message is added. 
This package sets up shared polite and assertive live regions near your app root, ready to use. 
Components can then call `announce()` instead of creating and managing their own regions.

Messages are published immediately. This package manages live regions and routing,
not a queue of announcements.

## Features
- Set the language of individual announcements
- Support repeated identical messages when needed
- Route announcements between root and modal hosts
- Debounce React state updates and cancel scheduled feedback when inputs change or components unmount

## How to Use

### Set up the root host

A host is a mounted set of live regions. The root host is the app’s default announcement destination.

Mount one host near your app root and keep it mounted across navigation:

```tsx
import { AnnounceLiveRegion } from "@gcforms/announce";

export function App() {
  return (
    <>
      {/* Your app */}
      <AnnounceLiveRegion />
    </>
  );
}
```

The host includes its own visually hidden styles; no stylesheet is needed.
Requests made before a host registers, or while no host is active, are dropped.

### Announce an update

Call `announce()` from client-side event handlers or effects, not during render:

```ts
import { announce, Priority } from "@gcforms/announce";

announce("Your changes have been saved."); // Polite by default
announce("Your session is about to expire.", Priority.HIGH);
```

Use assertive announcements sparingly: they can interrupt what the screen reader
is already saying. Ideally keep important information available in the interface also.

Pass options as the third argument:

```ts
announce("Bonjour.", Priority.LOW, { lang: "fr" });
announce("Your changes have been saved.", Priority.LOW, { allowDuplicates: true });
```

`lang` sets language metadata, not a translation. Omit it to inherit the host's
language. Identical consecutive messages with the same language and priority are
normally suppressed for one second after publication; `allowDuplicates` bypasses
that check. Repeated speech still depends on the browser and screen reader.

### Announce React state changes

Use `useAnnounce()` inside a component for feedback that changes with state:

```tsx
import { useAnnounce } from "@gcforms/announce";

// Inside your component:
useAnnounce(resultsMessage, {
  active: isOpen,
  delay: 400,
  debounceKey: searchText,
  skipOnOpen: true,
});
```

The hook waits until updates settle, then submits the latest message. Changing
inputs, closing the UI, or unmounting cancels its scheduled feedback, not speech
already published.

| Option | Default | Purpose |
| --- | --- | --- |
| `active` | `true` | Pause feedback when `false` |
| `delay` | `0` | Wait this many milliseconds before publishing; must be finite and non-negative |
| `debounceKey` | — | Restart the delay when this value changes, even if the message stays the same |
| `skipOnOpen` | `false` | Skip initial feedback when becoming active, including on mount when active |

For a combobox, `debounceKey: searchText` waits for typing even when the result count
stays unchanged. `skipOnOpen: true` avoids extra feedback when the screen reader
already announces the control opening. Later changes still produce feedback.

`priority`, `lang`, and `allowDuplicates` work like the imperative API.
`debounceKey` doesn't bypass duplicate suppression; use `allowDuplicates` for that.

### Using inside a modal

Background live regions can become inaccessible while a modal is open. Keep the
root host mounted and add a host inside the modal so announcements stay accessible:

```tsx
import { AnnounceLiveRegion } from "@gcforms/announce";

// Inside your component, using your existing Modal component:
<Modal open={isOpen}>
  {/* Your modal content */}
  <AnnounceLiveRegion scope="modal" active={isOpen} />
</Modal>
```

- Keep the host inside the modal's accessible content, including when using a
  portal, and sync `active` with its open state.
- The latest registered active modal receives announcements. Deactivating or
  unmounting its host restores the previous modal or root.
- Keep using `announce()` or `useAnnounce()`. Each message goes to one host;
  published messages aren't replayed when hosts change.
- Background callers also route into the modal; their messages aren't filtered
  out. Pause irrelevant feedback yourself, using `active` with `useAnnounce()`.

**GC Forms integration:** Pass `withAnnounce` to the shared `Dialog` to enable its modal host.

## Debugging announcements

Enable routing logs in the browser's developer console:

```js
window.__GCFORMS_ANNOUNCE_DEBUG__ = true;
```

Set the flag to `false` to disable logs. It defaults to off and resets on a full page reload.

Logs show publication to root or modal hosts, plus requests skipped because of
duplicates, cancellation, empty messages, or a missing host. They include priority
and language, and published entries include the message text. These use
`console.log`, so enable the console's Info level if needed. Message text can include
filenames or sensitive information. Only enable logs with safe test data, and
check them before sharing.

Still silent? Try a temporary delay before calling `announce()`. Focus changes or
a file picker closing can compete with speech. If a delay helps, it's a timing
clue, not a guaranteed fix. Check focus handling too, especially when removing the
focused control, and retest with your target browsers and screen readers.

## What about rapid updates?

This package doesn’t queue or space out announcements. Rapid updates can overwrite each other before they’re spoken.
We tested pacing: it helped NVDA/JAWS and some VoiceOver cases, but results varied by browser, message length, and priority. We’ve left scheduling out of this version to keep things simple. 
See [#8104](https://github.com/cds-snc/platform-forms-client/pull/8104/).

For related updates, consider combining them into one meaningful message before calling announce(). Automatic combining isn’t currently planned—the caller knows best which messages belong together.
