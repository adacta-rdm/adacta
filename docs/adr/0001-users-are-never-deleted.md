# Users are never deleted

Each column that names a user, such as `metadataCreatorId`, references
`User.id` with `onDelete: "restrict"`. Records must stay readable and keep
their creator. A cascade would delete the records, and `set null` would remove
the creator. To remove a user, we will anonymize the `User` row: replace the
name and the email, and keep the ID.
