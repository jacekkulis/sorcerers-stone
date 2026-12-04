// Claude Code names a project's dir after its working directory, every non-alphanumeric as "-".
export const sanitize = (path) => path.replace(/[^A-Za-z0-9]/g, '-')
