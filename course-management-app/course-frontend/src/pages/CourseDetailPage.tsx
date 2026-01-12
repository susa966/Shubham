import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { coursesApi, enrollmentsApi, paymentSettingsApi, Course } from '../services/api';
import { useAuth } from '../contexts/AuthContext';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Badge } from '../components/ui/badge';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '../components/ui/dialog';
import { BookOpen, CheckCircle, ArrowLeft, CreditCard } from 'lucide-react';

export function CourseDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [course, setCourse] = useState<Course | null>(null);
  const [loading, setLoading] = useState(true);
  const [enrolled, setEnrolled] = useState(false);
  const [purchasing, setPurchasing] = useState(false);
  const [showCheckout, setShowCheckout] = useState(false);
  const [paymentInfo, setPaymentInfo] = useState('');
  const [purchaseSuccess, setPurchaseSuccess] = useState(false);

  useEffect(() => {
    if (id) {
      loadCourse();
      loadPaymentSettings();
      if (user) {
        checkEnrollment();
      }
    }
  }, [id, user]);

  const loadCourse = async () => {
    try {
      const { course } = await coursesApi.getById(id!);
      setCourse(course);
    } catch (error) {
      console.error('Failed to load course:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadPaymentSettings = async () => {
    try {
      const { settings } = await paymentSettingsApi.get();
      setPaymentInfo(settings.content);
    } catch (error) {
      console.error('Failed to load payment settings:', error);
    }
  };

  const checkEnrollment = async () => {
    try {
      const { enrolled } = await enrollmentsApi.checkEnrollment(id!);
      setEnrolled(enrolled);
    } catch (error) {
      console.error('Failed to check enrollment:', error);
    }
  };

  const handlePurchase = async () => {
    if (!user) {
      navigate('/login');
      return;
    }

    setPurchasing(true);
    try {
      await enrollmentsApi.purchase(id!);
      setPurchaseSuccess(true);
      setEnrolled(true);
    } catch (error) {
      console.error('Failed to purchase course:', error);
      alert(error instanceof Error ? error.message : 'Purchase failed');
    } finally {
      setPurchasing(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600" />
      </div>
    );
  }

  if (!course) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <h2 className="text-2xl font-bold text-gray-900 mb-2">Course not found</h2>
          <Button onClick={() => navigate('/')}>Back to Courses</Button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <Button
          variant="ghost"
          onClick={() => navigate('/')}
          className="mb-6 flex items-center gap-2"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Courses
        </Button>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2">
            <div className="bg-white rounded-lg shadow-sm overflow-hidden">
              <div className="h-64 md:h-96 bg-gray-200">
                {course.image_url ? (
                  <img
                    src={course.image_url}
                    alt={course.title}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-blue-100 to-blue-200">
                    <BookOpen className="h-24 w-24 text-blue-400" />
                  </div>
                )}
              </div>
              <div className="p-6">
                <div className="flex items-start justify-between gap-4 mb-4">
                  <h1 className="text-3xl font-bold text-gray-900">{course.title}</h1>
                  {course.category && (
                    <Badge variant="secondary" className="shrink-0">
                      {course.category}
                    </Badge>
                  )}
                </div>
                <div className="prose max-w-none">
                  <h3 className="text-lg font-semibold text-gray-900 mb-2">About this course</h3>
                  <p className="text-gray-600 whitespace-pre-wrap">
                    {course.description || 'No description available for this course.'}
                  </p>
                </div>
              </div>
            </div>
          </div>

          <div className="lg:col-span-1">
            <Card className="sticky top-24">
              <CardHeader>
                <CardTitle className="text-3xl text-blue-600">
                  ${course.price.toFixed(2)}
                </CardTitle>
                <CardDescription>One-time purchase</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {enrolled ? (
                  <div className="bg-green-50 border border-green-200 rounded-lg p-4 flex items-center gap-3">
                    <CheckCircle className="h-6 w-6 text-green-600" />
                    <div>
                      <p className="font-medium text-green-800">You own this course</p>
                      <p className="text-sm text-green-600">Access your course anytime</p>
                    </div>
                  </div>
                ) : (
                  <>
                    <Button
                      className="w-full"
                      size="lg"
                      onClick={() => setShowCheckout(true)}
                    >
                      <CreditCard className="h-5 w-5 mr-2" />
                      Buy Now
                    </Button>
                    <p className="text-sm text-gray-500 text-center">
                      Secure checkout with instant access
                    </p>
                  </>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      </div>

      <Dialog open={showCheckout} onOpenChange={setShowCheckout}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Complete Your Purchase</DialogTitle>
            <DialogDescription>
              You're about to purchase: {course.title}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="bg-gray-50 rounded-lg p-4">
              <div className="flex justify-between items-center mb-2">
                <span className="text-gray-600">Course Price</span>
                <span className="font-bold text-lg">${course.price.toFixed(2)}</span>
              </div>
            </div>
            {paymentInfo && (
              <div className="bg-blue-50 rounded-lg p-4">
                <h4 className="font-medium text-blue-900 mb-2">Payment Options</h4>
                <p className="text-sm text-blue-700 whitespace-pre-wrap">{paymentInfo}</p>
              </div>
            )}
            <p className="text-sm text-gray-500">
              This is a simulated checkout. Click "Confirm Purchase" to complete your enrollment.
            </p>
          </div>
          <DialogFooter className="flex gap-2">
            <Button variant="outline" onClick={() => setShowCheckout(false)}>
              Cancel
            </Button>
            <Button onClick={handlePurchase} disabled={purchasing}>
              {purchasing ? 'Processing...' : 'Confirm Purchase'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={purchaseSuccess} onOpenChange={setPurchaseSuccess}>
        <DialogContent className="sm:max-w-md text-center">
          <div className="flex justify-center mb-4">
            <CheckCircle className="h-16 w-16 text-green-500" />
          </div>
          <DialogHeader>
            <DialogTitle className="text-center">Purchase Successful!</DialogTitle>
            <DialogDescription className="text-center">
              You now have access to "{course.title}". Start learning today!
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="flex justify-center">
            <Button onClick={() => {
              setPurchaseSuccess(false);
              setShowCheckout(false);
            }}>
              Continue
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
