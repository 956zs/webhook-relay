# Webhook Relay Usage Guide

Transform any webhook into beautiful Discord Embed messages.

---

## Quick Start

### 1. Create an Endpoint

1. Go to **Endpoints** page
2. Click **Create Endpoint**
3. Fill in:
   - **Name**: Endpoint name (e.g., `Mix Space Blog`)
   - **Discord Webhook URL**: Your Discord webhook URL
4. Click **Create**

You'll get a webhook URL: `https://your-domain/hook/your-slug`

### 2. Capture Your First Webhook

1. Open the endpoint's settings page
2. Enable **Capture Mode**
3. Send a test webhook from your source service
4. Check the **Template Builder** tab to see the captured payload

### 3. Create a Template

1. Go to **Template Builder** tab
2. Use the **JSON Tree Viewer** to explore your payload structure
3. Click on field names to insert variable templates (e.g., `{{data.title}}`)
4. Design your Discord Embed:
   - Title, Description, Color
   - Footer, Thumbnail, Image
   - Fields (multiple)
5. Click **Create Template** to save

### 4. Enable Forwarding

1. Go back to **Settings** tab
2. Disable **Capture Mode**
3. Select your **Default Template**
4. Click **Save**

Now webhooks will be transformed into Discord Embeds and forwarded!

---

## Advanced Features

### Event Routing

When your webhook source sends multiple event types (e.g., `POST_CREATE`, `POST_UPDATE`, `COMMENT_NEW`), you can assign different templates to each event.

**Setup:**

1. Ensure your source sends `X-Webhook-Event` header
2. In the **Settings** page under "Event Routing":
   - Select an event type (from recorded events)
   - Select the corresponding template
   - Click "Add"

**Processing Logic:**

```
Incoming Webhook
  ↓
Check X-Webhook-Event header
  ↓
In "Ignored Events" list? → Silently ignore
  ↓
Has matching event route? → Forward with that template
  ↓
No match? → Use Default Template
  ↓
No Default Template?
  ↓
  Has event routing configured? → Auto-capture (smart mode)
  No routing configured? → Forward raw payload
```

### Ignored Events

Some events (like `health_check`, `ping`) may not need processing.

Add event types to the "Ignored Events" list. These will be silently ignored (not logged, not forwarded).

### AI Template Generation

Use AI to automatically analyze payloads and generate Discord Embed templates.

**Setup:**

1. Go to **Settings** page
2. Under "AI Settings":
   - Select Provider (OpenAI or Gemini)
   - Enter your API Key
   - Select a model
3. Save settings

**Usage:**

1. Open a Template edit page
2. Select a captured log sample
3. Click **Generate with AI**
4. AI will automatically generate the Embed configuration

---

## Variable Syntax

Use `{{path.to.value}}` syntax to insert dynamic values in templates.

**Examples:**

| Template Syntax | Payload | Result |
|-----------------|---------|--------|
| `{{title}}` | `{"title": "Hello"}` | `Hello` |
| `{{data.post.title}}` | `{"data": {"post": {"title": "Hi"}}}` | `Hi` |
| `{{author.name}}` | `{"author": {"name": "John"}}` | `John` |

**Tips:**
- Click field names in JSON Tree Viewer to auto-insert variables
- Mix text and variables: `New Post: {{data.title}} by {{author.name}}`

---

## Troubleshooting

### Webhook Not Forwarding

1. Ensure **Capture Mode** is disabled
2. Verify you've selected a **Default Template** or set up event routing
3. Check the **Logs** page for request status

### Discord Display Errors

1. Verify Discord Webhook URL is correct
2. Check error messages in the Logs page
3. Ensure URL fields in Embed config contain valid URLs

### AI Generation Failed

1. Verify your API Key is correct
2. Ensure you've selected a valid model
3. Check browser Console for error messages
