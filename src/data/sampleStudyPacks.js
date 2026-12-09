export const SAMPLE_STUDY_PACKS = [
  {
    docId: 'sample-os-deadlocks',
    docName: 'OS_Deadlocks_Notes.pdf',
    label: 'OS: Deadlocks & Banker’s Algo',
    pageCount: 3,
    chunkCount: 3,
    wordCount: 365,
    isSample: true,
    preview:
      'A deadlock is a situation in an operating system where a set of processes are blocked because each process holds a resource and waits for another resource held by some other process.',
    chunks: [
      {
        id: 'sample-os-p1-c0',
        docId: 'sample-os-deadlocks',
        docName: 'OS_Deadlocks_Notes.pdf',
        page: 1,
        text: 'Unit 3: Deadlocks in Operating Systems. A deadlock occurs when a set of processes are permanently blocked because each process holds at least one resource and waits to acquire a resource currently held by another process in the same set. Coffman (1971) proved four necessary conditions must hold simultaneously: (1) Mutual Exclusion: at least one resource is non-shareable; (2) Hold and Wait: a process holds one resource while waiting for others; (3) No Preemption: resources cannot be forcibly taken away; (4) Circular Wait: a closed chain P0 -> P1 -> ... -> Pn -> P0 exists.',
      },
      {
        id: 'sample-os-p2-c0',
        docId: 'sample-os-deadlocks',
        docName: 'OS_Deadlocks_Notes.pdf',
        page: 2,
        text: 'Deadlock Prevention & Avoidance: Prevention breaks at least one of the four Coffman conditions. For example, imposing a total ordering on resource types prevents Circular Wait, and requiring processes to request all resources upfront eliminates Hold and Wait (though it lowers resource utilization). Deadlock Avoidance uses prior knowledge of maximum resource needs. Dijkstra’s Banker’s Algorithm checks whether granting a request leaves the system in a Safe State (where a safe sequence <P1, P2, ..., Pn> exists such that every process can finish using Available + Allocation).',
      },
      {
        id: 'sample-os-p3-c0',
        docId: 'sample-os-deadlocks',
        docName: 'OS_Deadlocks_Notes.pdf',
        page: 3,
        text: 'Deadlock Detection & Recovery: In single-instance resource systems, a Wait-For Graph detects deadlocks whenever a cycle exists (O(V^2)). Recovery strategies include process termination (abort all deadlocked processes or abort one at a time in priority/cost order) and resource preemption (selecting a victim, rolling back state, and preventing starvation via rollback counters). Exam Note: Distinguish carefully between Safe State and Deadlock—an unsafe state does not immediately mean deadlock, only that deadlock could occur.',
      },
    ],
  },
  {
    docId: 'sample-dbms-norm',
    docName: 'DBMS_Normalization_ACID.pdf',
    label: 'DBMS: Normalization & ACID',
    pageCount: 2,
    chunkCount: 2,
    wordCount: 255,
    isSample: true,
    preview:
      'Database normalization organizes relational tables to minimize data redundancy and eliminate insertion, update, and deletion anomalies.',
    chunks: [
      {
        id: 'sample-dbms-p1-c0',
        docId: 'sample-dbms-norm',
        docName: 'DBMS_Normalization_ACID.pdf',
        page: 1,
        text: 'Normalization Normal Forms: First Normal Form (1NF) requires atomic attribute values with no repeating groups. Second Normal Form (2NF) requires 1NF plus no partial dependency (no non-prime attribute depends on a proper subset of a candidate key). Third Normal Form (3NF) requires 2NF plus no transitive dependency (non-prime -> non-prime). Boyce-Codd Normal Form (BCNF) strengthens 3NF: for every non-trivial functional dependency X -> Y, X must be a superkey. Note: BCNF always eliminates redundancy from functional dependencies, though dependency preservation is guaranteed in 3NF and not always in BCNF.',
      },
      {
        id: 'sample-dbms-p2-c0',
        docId: 'sample-dbms-norm',
        docName: 'DBMS_Normalization_ACID.pdf',
        page: 2,
        text: 'Transaction Management & ACID Properties: Atomicity (all-or-nothing execution via undo/redo logs), Consistency (transactions preserve database integrity constraints), Isolation (concurrent transactions execute without interfering, enforced via Two-Phase Locking or MVCC), and Durability (committed changes survive crashes via Write-Ahead Logging).',
      },
    ],
  },
];
