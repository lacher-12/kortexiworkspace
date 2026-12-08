import type { WorkspaceAppId, WorkspaceAppMeta } from '../types/kortex';

export const WORKSPACE_APPS: WorkspaceAppMeta[] = [
  {
    id: 'gmail',
    name: 'Gmail',
    shortDesc: 'Summarize unread mail & draft replies',
    mentionTag: '@Gmail',
    topBarQuick: true,
  },
  {
    id: 'docs',
    name: 'Docs',
    shortDesc: 'Read & draft Google Docs',
    mentionTag: '@Docs',
    topBarQuick: true,
  },
  {
    id: 'sheets',
    name: 'Sheets',
    shortDesc: 'Analyze spreadsheet tables',
    mentionTag: '@Sheets',
    topBarQuick: true,
  },
  {
    id: 'forms',
    name: 'Forms',
    shortDesc: 'Build & inspect Google Forms',
    mentionTag: '@Forms',
    topBarQuick: true,
  },
  {
    id: 'contacts',
    name: 'Contacts',
    shortDesc: 'Look up people & addresses',
    mentionTag: '@Contacts',
    topBarQuick: true,
  },
  {
    id: 'drive',
    name: 'Drive',
    shortDesc: 'Browse & attach Drive files',
    mentionTag: '@Drive',
    vipOnly: true,
  },
  {
    id: 'calendar',
    name: 'Calendar',
    shortDesc: 'Check upcoming meetings & schedule',
    mentionTag: '@Calendar',
  },
  {
    id: 'slides',
    name: 'Slides',
    shortDesc: 'Extract slide deck outlines',
    mentionTag: '@Slides',
  },
  {
    id: 'tasks',
    name: 'Tasks',
    shortDesc: 'Track & create to-do items',
    mentionTag: '@Tasks',
  },
  {
    id: 'chat',
    name: 'Chat',
    shortDesc: 'Read & post in Workspace spaces',
    mentionTag: '@Chat',
    enterpriseNote: 'Requires a Business/Enterprise Workspace account & Chat app setup.',
  },
  {
    id: 'keep',
    name: 'Keep',
    shortDesc: 'Sync quick notes & checklists',
    mentionTag: '@Keep',
    enterpriseNote: 'Keep API requires Google Workspace Enterprise domain-wide delegation.',
  },
  {
    id: 'meet',
    name: 'Meet',
    shortDesc: 'Create instant Meet conference links',
    mentionTag: '@Meet',
  },
];

export interface WorkspaceSummaryResult {
  appId: WorkspaceAppId;
  summaryText: string;
  tableData?: { headers: string[]; rows: string[][] };
  items: Array<{ id: string; title: string; detail: string }>;
}

async function fetchGoogleApi(url: string, accessToken: string, init?: RequestInit) {
  const response = await fetch(url, {
    ...init,
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
      ...(init?.headers || {}),
    },
  });
  const data = await response.json();
  if (!response.ok) {
    const errMsg = data?.error?.message || `Google API returned ${response.status}`;
    throw new Error(errMsg);
  }
  return data;
}

export async function fetchWorkspaceAppContext(
  appId: WorkspaceAppId,
  accessToken: string,
  extraId?: string
): Promise<WorkspaceSummaryResult> {
  switch (appId) {
    case 'gmail': {
      const list = await fetchGoogleApi(
        'https://gmail.googleapis.com/gmail/v1/users/me/messages?maxResults=5&q=in:inbox',
        accessToken
      );
      const messages = list.messages || [];
      const items: Array<{ id: string; title: string; detail: string }> = [];
      for (const m of messages.slice(0, 5)) {
        const msg = await fetchGoogleApi(
          `https://gmail.googleapis.com/gmail/v1/users/me/messages/${encodeURIComponent(m.id)}?format=metadata&metadataHeaders=Subject&metadataHeaders=From`,
          accessToken
        );
        const headers = (msg.payload?.headers || []) as Array<{ name: string; value: string }>;
        const subject = headers.find((h) => h.name === 'Subject')?.value || '(No Subject)';
        const from = headers.find((h) => h.name === 'From')?.value || 'Unknown sender';
        items.push({ id: m.id, title: subject, detail: `${from} — ${msg.snippet || ''}` });
      }
      return {
        appId,
        summaryText: items
          .map((i, idx) => `${idx + 1}. **${i.title}** (${i.detail})`)
          .join('\n'),
        items,
      };
    }

    case 'drive': {
      const data = await fetchGoogleApi(
        'https://www.googleapis.com/drive/v3/files?pageSize=8&fields=files(id,name,mimeType,modifiedTime)',
        accessToken
      );
      const files = (data.files || []) as Array<{
        id: string;
        name: string;
        mimeType: string;
        modifiedTime?: string;
      }>;
      const items = files.map((f) => ({
        id: f.id,
        title: f.name,
        detail: `${f.mimeType.split('.').pop() || 'file'} · Updated ${f.modifiedTime ? new Date(f.modifiedTime).toLocaleDateString() : 'recently'}`,
      }));
      return {
        appId,
        summaryText: items.map((i) => `- ${i.title} (${i.detail})`).join('\n'),
        items,
      };
    }

    case 'calendar': {
      const nowIso = encodeURIComponent(new Date().toISOString());
      const data = await fetchGoogleApi(
        `https://www.googleapis.com/calendar/v3/calendars/primary/events?timeMin=${nowIso}&maxResults=6&singleEvents=true&orderBy=startTime`,
        accessToken
      );
      const events = (data.items || []) as Array<{
        id: string;
        summary?: string;
        start?: { dateTime?: string; date?: string };
      }>;
      const items = events.map((ev) => ({
        id: ev.id,
        title: ev.summary || 'Untitled Event',
        detail: ev.start?.dateTime
          ? new Date(ev.start.dateTime).toLocaleString()
          : ev.start?.date || 'All day',
      }));
      return {
        appId,
        summaryText: items.map((i) => `- **${i.title}** at ${i.detail}`).join('\n'),
        items,
      };
    }

    case 'contacts': {
      const data = await fetchGoogleApi(
        'https://people.googleapis.com/v1/people/me/connections?personFields=names,emailAddresses,phoneNumbers&pageSize=8',
        accessToken
      );
      const conns = (data.connections || []) as Array<{
        resourceName: string;
        names?: Array<{ displayName?: string }>;
        emailAddresses?: Array<{ value?: string }>;
      }>;
      const items = conns.map((c) => ({
        id: c.resourceName,
        title: c.names?.[0]?.displayName || 'Unnamed Contact',
        detail: c.emailAddresses?.[0]?.value || 'No email listed',
      }));
      return {
        appId,
        summaryText: items.map((i) => `- ${i.title} (${i.detail})`).join('\n'),
        items,
      };
    }

    case 'tasks': {
      const lists = await fetchGoogleApi(
        'https://tasks.googleapis.com/tasks/v1/users/@me/lists?maxResults=1',
        accessToken
      );
      const listId = lists.items?.[0]?.id || '@default';
      const data = await fetchGoogleApi(
        `https://tasks.googleapis.com/tasks/v1/lists/${encodeURIComponent(listId)}/tasks?maxResults=8`,
        accessToken
      );
      const tasks = (data.items || []) as Array<{ id: string; title: string; status: string }>;
      const items = tasks.map((t) => ({
        id: t.id,
        title: t.title || 'Untitled Task',
        detail: t.status === 'completed' ? 'Completed' : 'Pending',
      }));
      return {
        appId,
        summaryText: items.map((i) => `- [${i.detail === 'Completed' ? 'x' : ' '}] ${i.title}`).join('\n'),
        items,
      };
    }

    case 'sheets': {
      if (!extraId) {
        const driveFiles = await fetchGoogleApi(
          "https://www.googleapis.com/drive/v3/files?q=mimeType='application/vnd.google-apps.spreadsheet'&pageSize=5&fields=files(id,name)",
          accessToken
        );
        const firstId = driveFiles.files?.[0]?.id;
        if (!firstId) {
          return {
            appId,
            summaryText: 'No spreadsheets found in your account. Paste a Google Sheet ID to inspect it.',
            items: [],
          };
        }
        extraId = firstId;
      }
      const safeId = encodeURIComponent(extraId!.trim());
      const sheet = await fetchGoogleApi(
        `https://sheets.googleapis.com/v4/spreadsheets/${safeId}/values/A1:E12`,
        accessToken
      );
      const values = (sheet.values || []) as string[][];
      const headers = values[0] || ['Column A'];
      const rows = values.slice(1);
      return {
        appId,
        summaryText: `Loaded ${rows.length} rows from Google Sheet.`,
        tableData: { headers, rows },
        items: rows.map((r, idx) => ({
          id: String(idx),
          title: r[0] || `Row ${idx + 1}`,
          detail: r.slice(1).join(' | '),
        })),
      };
    }

    case 'docs': {
      if (!extraId) {
        return {
          appId,
          summaryText: 'Provide a Google Doc ID or ask Kortex to draft a new Google Doc.',
          items: [],
        };
      }
      const safeId = encodeURIComponent(extraId.trim());
      const docData = await fetchGoogleApi(
        `https://docs.googleapis.com/v1/documents/${safeId}`,
        accessToken
      );
      return {
        appId,
        summaryText: `Loaded Google Doc: **${docData.title || 'Untitled Document'}**`,
        items: [{ id: safeId, title: docData.title || 'Document', detail: 'Ready to summarize' }],
      };
    }

    case 'slides': {
      if (!extraId) {
        return {
          appId,
          summaryText: 'Provide a Google Slides presentation ID to inspect slide notes.',
          items: [],
        };
      }
      const safeId = encodeURIComponent(extraId.trim());
      const pres = await fetchGoogleApi(
        `https://slides.googleapis.com/v1/presentations/${safeId}`,
        accessToken
      );
      return {
        appId,
        summaryText: `Loaded Slides deck **${pres.title || 'Presentation'}** (${(pres.slides || []).length} slides).`,
        items: [
          {
            id: safeId,
            title: pres.title || 'Slides Deck',
            detail: `${(pres.slides || []).length} slides`,
          },
        ],
      };
    }

    case 'forms': {
      if (!extraId) {
        return {
          appId,
          summaryText: 'Ready to create a new Google Form or inspect an existing Form ID.',
          items: [],
        };
      }
      const safeId = encodeURIComponent(extraId.trim());
      const form = await fetchGoogleApi(
        `https://forms.googleapis.com/v1/forms/${safeId}`,
        accessToken
      );
      return {
        appId,
        summaryText: `Loaded Google Form: **${form.info?.title || 'Untitled Form'}**`,
        items: [{ id: safeId, title: form.info?.title || 'Form', detail: 'Form loaded' }],
      };
    }

    case 'chat': {
      const spaces = await fetchGoogleApi('https://chat.googleapis.com/v1/spaces', accessToken);
      const list = (spaces.spaces || []) as Array<{ name: string; displayName?: string }>;
      const items = list.map((s) => ({
        id: s.name,
        title: s.displayName || s.name,
        detail: 'Google Chat space',
      }));
      return {
        appId,
        summaryText: items.map((i) => `- ${i.title}`).join('\n') || 'No Chat spaces found.',
        items,
      };
    }

    case 'meet': {
      return {
        appId,
        summaryText: 'Ready to create a new Google Meet conference space on confirmation.',
        items: [],
      };
    }

    case 'keep': {
      return {
        appId,
        summaryText:
          'Google Keep API requires Business/Enterprise Workspace domain-wide delegation. You can still paste or attach notes directly into Kortex.',
        items: [],
      };
    }
  }
}

export async function sendGmailMessage(
  accessToken: string,
  to: string,
  subject: string,
  body: string
): Promise<string> {
  const mime = [`To: ${to}`, `Subject: ${subject}`, 'Content-Type: text/plain; charset="UTF-8"', '', body].join(
    '\r\n'
  );
  const raw = btoa(unescape(encodeURIComponent(mime)))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
  await fetchGoogleApi('https://gmail.googleapis.com/gmail/v1/users/me/messages/send', accessToken, {
    method: 'POST',
    body: JSON.stringify({ raw }),
  });
  return `Email sent to ${to} with subject "${subject}".`;
}

export async function createGoogleDoc(accessToken: string, title: string): Promise<string> {
  const data = await fetchGoogleApi('https://docs.googleapis.com/v1/documents', accessToken, {
    method: 'POST',
    body: JSON.stringify({ title }),
  });
  return `Created Google Doc "${data.title}" (ID: ${data.documentId}).`;
}

export async function createGoogleForm(accessToken: string, title: string): Promise<string> {
  const data = await fetchGoogleApi('https://forms.googleapis.com/v1/forms', accessToken, {
    method: 'POST',
    body: JSON.stringify({ info: { title, documentTitle: title } }),
  });
  return `Created Google Form "${data.info?.title}" (Responder URI: ${data.responderUri || data.formId}).`;
}

export async function createGoogleTask(accessToken: string, title: string, notes?: string): Promise<string> {
  const data = await fetchGoogleApi(
    'https://tasks.googleapis.com/tasks/v1/lists/@default/tasks',
    accessToken,
    {
      method: 'POST',
      body: JSON.stringify({ title, notes }),
    }
  );
  return `Added Google Task "${data.title}".`;
}

export async function createGoogleMeetSpace(accessToken: string): Promise<string> {
  const data = await fetchGoogleApi('https://meet.googleapis.com/v2/spaces', accessToken, {
    method: 'POST',
    body: JSON.stringify({}),
  });
  return `Created Google Meet room: ${data.meetingUri || data.name}`;
}

export async function createCalendarEvent(
  accessToken: string,
  summary: string,
  startIso: string,
  endIso: string
): Promise<string> {
  const data = await fetchGoogleApi(
    'https://www.googleapis.com/calendar/v3/calendars/primary/events',
    accessToken,
    {
      method: 'POST',
      body: JSON.stringify({
        summary,
        start: { dateTime: startIso },
        end: { dateTime: endIso },
      }),
    }
  );
  return `Scheduled "${data.summary}" on Google Calendar.`;
}
