# Shopify Partner Website

## Local preview

```bash
python3 -m http.server 4173
```

Open `http://127.0.0.1:4173`.

## EmailJS setup

`config.js` is configured with the supplied public EmailJS settings. EmailJS's public key is intended for browser use; **never place its private key in this website's source**. The private key shared during setup should be rotated in the EmailJS dashboard.

Configure the EmailJS template `template_g8gxr0s` with the form variables below and the intended recipient. The Shopify.dev program form sends its success flow to `/application-progress.html` only after EmailJS accepts the submission; it then shows the promoter and developer contact options.

The program form sends `store_name`, `store_email`, `store_url`, `owner_name`, `partner_id`, and `store_goals`. The partner form sends `partner_name`, `partner_email`, `partner_type`, `partner_website`, and `partner_message`.

## Supabase setup

1. Create a Supabase project.
2. Run the latest `supabase.sql` in the Supabase SQL editor. It creates/updates the partner table, applies RLS, and restricts public verification to one active partner profile matching the submitted ID.
3. The provided project URL and publishable anon key are configured in `/config.js`. A publishable key is safe to expose in browser code; never use a Supabase `service_role` key in the website.
4. In **Authentication → Users**, create an admin user and confirm the email.
5. In **SQL Editor**, assign the admin role to that user, replacing the email:

   ```sql
   update auth.users
   set raw_app_meta_data = coalesce(raw_app_meta_data, '{}'::jsonb) || '{"role":"admin"}'::jsonb
   where email = 'admin@example.com'
   returning id, email, raw_app_meta_data;
   ```

6. Re-run `supabase.sql` after schema changes; its columns and policies are safe to recreate.
7. Verify an active partner code at `/verify.html`, then sign in at `/admin.html` and create a partner profile.

For an already-configured project, run the latest `supabase.sql` before deploying this version. Public verification now calls `verify_partner`; the migration also removes anonymous direct access to the partner table.

Example admin metadata:

```json
{"role":"admin"}
```

The anonymous Supabase role cannot read the partner table directly. Public verification uses the `verify_partner` function to return only one active profile matching the submitted ID. The admin page has no public navigation link and partner-management operations are protected by Supabase authentication and RLS policies. Direct URL access is possible, but the portal requires an authenticated admin user.

The private admin portal is available at `/admin` (also `/admin.html` on Netlify). It manages partner profiles with name, partner ID, skills, services, personal email, years of experience, stores handled, website, and status. Profiles are returned publicly only when their status is active and the matching ID is provided. The admin portal is not linked in public navigation.

## Shopify signup link

The site signup actions use the supplied Shopify account signup URL. The separate “Apply now” action on the Shopify.dev program page remains an application form.

## Netlify deployment

1. Create or connect a Netlify site.
2. Set the publish directory to `.`.
3. Deploy this folder with the Netlify CLI or Git integration.
4. Optionally configure the custom domain in Netlify DNS.

Pages:

- `/` - homepage
- `/partners.html` - partner pathways
- `/program.html` - Shopify.dev application
- `/verify.html` - public partner verification
- `/admin.html` - Supabase admin portal
- `/application-progress.html` - animated post-submission steps
- `/application-contacts.html` - promoter and developer contact options

The legacy `/shopify_dev.html` and `/Shopify_partner.html` prototypes are not part of the current application flow.
