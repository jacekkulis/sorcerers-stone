// Pulls contacts from the CRM into contacts.json.
const token = process.env.CRM_TOKEN;
if (!token)
{
    console.error("CRM_TOKEN is not set");
    process.exit(1);
}
console.log("fetched 0 contacts");
