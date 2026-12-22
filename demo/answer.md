A queue with three occupied slots rejects a fourth job. The caller only sees the status.

```mermaid
sequenceDiagram
Caller->>Submit: submit(3)
Submit->>Queue: queue(3)
Queue-->>Submit: false
Submit-->>Caller: 429
```

### Step 1 — client.ts

```ts
const status = submit(3);
```

The client supplies the number of occupied slots.

### Step 2 — submit.ts

```ts
const accepted = queue(n);
```

The handler asks the queue for a decision.

### Step 3 — queue.ts

```ts
return n < 3;
```

The boundary is strict. Three occupied slots leave no room.

### Step 4 — submit.ts

```ts
return accepted ? 202 : 429;
```

Two occupied slots would give 202. At three, the caller gets 429.
