import { useState, useEffect } from 'react';
import { paymentSettingsApi } from '../../services/api';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../ui/card';
import { Button } from '../ui/button';
import { Textarea } from '../ui/textarea';
import { Label } from '../ui/label';
import { CreditCard, Save, CheckCircle } from 'lucide-react';

export function PaymentSettings() {
  const [content, setContent] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    loadSettings();
  }, []);

  const loadSettings = async () => {
    try {
      const { settings } = await paymentSettingsApi.get();
      setContent(settings.content || '');
    } catch (error) {
      console.error('Failed to load payment settings:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    setSaving(true);
    setSaved(false);
    try {
      await paymentSettingsApi.update(content);
      setSaved(true);
      setTimeout(() => setSaved(false), 3000);
    } catch (error) {
      console.error('Failed to save payment settings:', error);
      alert(error instanceof Error ? error.message : 'Failed to save settings');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Payment Settings</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="animate-pulse space-y-4">
            <div className="h-32 bg-gray-200 rounded" />
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <CreditCard className="h-5 w-5" />
          Payment Settings
        </CardTitle>
        <CardDescription>
          Configure the payment options text that displays on the student checkout page
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="payment-content">Payment Options Text</Label>
          <Textarea
            id="payment-content"
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder="Enter payment instructions for students...&#10;&#10;Example:&#10;Pay via UPI: example@upi&#10;Bank Transfer: Account No: 1234567890, IFSC: ABCD0001234"
            rows={8}
            className="font-mono text-sm"
          />
          <p className="text-sm text-gray-500">
            This text will be shown to students during the checkout process.
            You can include UPI IDs, bank account details, or any other payment instructions.
          </p>
        </div>

        <div className="flex items-center gap-4">
          <Button onClick={handleSave} disabled={saving} className="flex items-center gap-2">
            {saving ? (
              <>Saving...</>
            ) : saved ? (
              <>
                <CheckCircle className="h-4 w-4" />
                Saved!
              </>
            ) : (
              <>
                <Save className="h-4 w-4" />
                Save Settings
              </>
            )}
          </Button>
          {saved && (
            <span className="text-sm text-green-600">
              Payment settings updated successfully
            </span>
          )}
        </div>

        <div className="mt-6 p-4 bg-gray-50 rounded-lg">
          <h4 className="font-medium text-gray-900 mb-2">Preview</h4>
          <div className="bg-blue-50 rounded-lg p-4">
            <h5 className="font-medium text-blue-900 mb-2">Payment Options</h5>
            <p className="text-sm text-blue-700 whitespace-pre-wrap">
              {content || 'No payment options configured'}
            </p>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
