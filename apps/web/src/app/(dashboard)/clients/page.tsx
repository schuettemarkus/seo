'use client';

import { useState } from 'react';
import {
  Button,
  Card,
  CardHeader,
  CardTitle,
  CardContent,
  Input,
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  Badge,
} from '@seo-platform/ui';
import { Plus, Globe, MoreHorizontal } from 'lucide-react';

interface ClientForm {
  name: string;
  domain: string;
  brandRegex: string;
}

export default function ClientsPage() {
  const [showCreate, setShowCreate] = useState(false);
  const [form, setForm] = useState<ClientForm>({
    name: '',
    domain: '',
    brandRegex: '',
  });
  const [saving, setSaving] = useState(false);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);

    const res = await fetch('/api/clients', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(form),
    });

    if (res.ok) {
      setShowCreate(false);
      setForm({ name: '', domain: '', brandRegex: '' });
      window.location.reload();
    }

    setSaving(false);
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-h1">Clients</h1>
          <p className="text-muted-foreground mt-1">
            Manage your client websites
          </p>
        </div>
        <Button onClick={() => setShowCreate(true)}>
          <Plus className="h-4 w-4" />
          Add client
        </Button>
      </div>

      {/* Empty state */}
      <Card>
        <CardContent className="flex flex-col items-center justify-center py-16">
          <Globe className="h-12 w-12 text-muted-foreground/50 mb-4" />
          <h3 className="text-lg font-medium mb-1">No clients yet</h3>
          <p className="text-sm text-muted-foreground mb-4">
            Add your first client to start tracking their SEO & AI visibility.
          </p>
          <Button onClick={() => setShowCreate(true)}>
            <Plus className="h-4 w-4" />
            Add your first client
          </Button>
        </CardContent>
      </Card>

      {/* Create dialog */}
      <Dialog open={showCreate} onOpenChange={setShowCreate}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add a new client</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleCreate} className="space-y-4 mt-4">
            <div className="space-y-2">
              <label htmlFor="name" className="text-sm font-medium">
                Client name
              </label>
              <Input
                id="name"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="Acme Corp"
                required
              />
            </div>
            <div className="space-y-2">
              <label htmlFor="domain" className="text-sm font-medium">
                Domain
              </label>
              <Input
                id="domain"
                value={form.domain}
                onChange={(e) => setForm({ ...form, domain: e.target.value })}
                placeholder="acme.com"
                required
              />
            </div>
            <div className="space-y-2">
              <label htmlFor="brandRegex" className="text-sm font-medium">
                Brand regex <Badge variant="secondary">Optional</Badge>
              </label>
              <Input
                id="brandRegex"
                value={form.brandRegex}
                onChange={(e) =>
                  setForm({ ...form, brandRegex: e.target.value })
                }
                placeholder="acme|acme corp"
              />
              <p className="text-xs text-muted-foreground">
                Used to split branded vs non-branded queries
              </p>
            </div>
            <div className="flex gap-2 justify-end">
              <Button
                type="button"
                variant="outline"
                onClick={() => setShowCreate(false)}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={saving}>
                {saving ? 'Creating...' : 'Create client'}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
