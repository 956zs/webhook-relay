# Webhook Relay Usage Guide

Turn any webhook into a Discord embed. The interface is in Traditional Chinese; this guide gives the label of each button with its meaning.

---

## Quick Start

### 1. Create an endpoint

1. Open **端點** (endpoints) and click **新增端點** (new endpoint)
2. Fill in the name and the Discord webhook URL. **網址名稱** is the last part of the address; leave it empty to get one
3. Leave **先收一則再設範本** (receive one first, then make the template) switched on
4. Click **新增端點**, then **複製網址** (copy address)

The address looks like `https://your-domain/hook/your-slug`.

### 2. Receive the first webhook

Send a test webhook from your source service. It appears on **最新訊息** (latest message) within five seconds, and nothing goes to Discord yet.

### 3. Create a template

1. Click **建立範本** (make template)
2. The received values stand on the right. Click a line of the message, then click a value to put it there, e.g. `{{data.title}}`
3. Type your own words around it. While a line is edited it shows what is written; otherwise it shows the result, with the received values in the colour of the message
4. **加上** (add) puts in fields, author, text, footer, pictures, a link or the time
5. **在 Discord 的樣子** shows the message as Discord draws it

### 4. Switch it on

Click **儲存並啟用** (save and switch on). From now on webhooks go to Discord.

---

## Endpoint states

| Label | Meaning |
|-------|---------|
| 轉送 | Forward to Discord |
| 只收不送 | Receive and keep, send nothing |
| 停用 | Refuse webhooks |

**密鑰** (secret): the sender has to put it into the `X-Webhook-Secret` header, or into `Authorization: Bearer …`.

## Events

When a source sends several kinds of events (e.g. `POST_CREATE`, `POST_UPDATE`), each can have its own template.

1. The source has to send the `X-Webhook-Event` header
2. On the endpoint's page, events that already came in are listed below **範本**. Add others with **加一種事件**
3. Choose a template for each, or **不理會** (ignore)

```
Webhook comes in
  ↓
Event set to 不理會? → ignored: not logged, not forwarded
  ↓
Endpoint set to 只收不送? → kept
  ↓
Event has its own template? → forwarded with it
  ↓
Endpoint has a template? → forwarded with that one
  ↓
Other events have templates? → kept, waits for a template
Otherwise → forwarded as it is
```

## Logs

**紀錄** lists every webhook. **再傳一次** (send again) repeats an entry with its original body and event, using the endpoint's current template and Discord URL. **原始內容** on the message shows what came in, what went to Discord and the headers.

## AI

1. In **設定** (settings) choose OpenAI or Gemini, enter the API key and save. The key stays in this browser; each request passes through the web server to the provider
2. Open a template and click **讓 AI 寫**. It is written from the payload on the right
3. Check it, then save

---

## Variables

| Template | Payload | Result |
|----------|---------|--------|
| `{{title}}` | `{"title": "Hello"}` | `Hello` |
| `{{data.post.title}}` | `{"data": {"post": {"title": "Hi"}}}` | `Hi` |
| `{{commits.0.message}}` | `{"commits": [{"message": "Fix"}]}` | `Fix` |

`{{commits[0].message}}` works as well. A value the payload lacks becomes empty.

---

## Troubleshooting

**Nothing arrives in Discord**

1. The endpoint has to be on **轉送**
2. **紀錄** → **沒送到** (not delivered) gives the reason
3. If it says that the webhook in Discord was deleted, put a new Discord URL into the endpoint and click **再傳一次**

**Discord refuses the message**

Link and picture lines have to hold a complete `https://` address after the values are put in.

**The AI writes nothing**

Check the key, the address and the model in **設定**. The reason stands next to the button.
