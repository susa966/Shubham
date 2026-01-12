import { useState, useEffect } from 'react';
import { enrollmentsApi, AdminEnrollment } from '../../services/api';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../ui/table';
import { Badge } from '../ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../ui/select';
import { Users } from 'lucide-react';

export function StudentOverview() {
  const [enrollments, setEnrollments] = useState<AdminEnrollment[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadEnrollments();
  }, []);

  const loadEnrollments = async () => {
    try {
      const { enrollments } = await enrollmentsApi.getAllEnrollments();
      setEnrollments(enrollments);
    } catch (error) {
      console.error('Failed to load enrollments:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleStatusChange = async (enrollmentId: string, newStatus: string) => {
    try {
      await enrollmentsApi.updateStatus(enrollmentId, newStatus);
      setEnrollments(enrollments.map(e => 
        e.id === enrollmentId ? { ...e, payment_status: newStatus as 'paid' | 'pending' } : e
      ));
    } catch (error) {
      console.error('Failed to update status:', error);
      alert('Failed to update payment status');
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  };

  if (loading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Student Enrollments</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="animate-pulse space-y-4">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-12 bg-gray-200 rounded" />
            ))}
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Users className="h-5 w-5" />
          Student Enrollments
        </CardTitle>
        <CardDescription>
          View and manage student course enrollments and payment status
        </CardDescription>
      </CardHeader>
      <CardContent>
        {enrollments.length === 0 ? (
          <div className="text-center py-8 text-gray-500">
            No enrollments yet
          </div>
        ) : (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Student Name</TableHead>
                  <TableHead>Email</TableHead>
                  <TableHead>Course</TableHead>
                  <TableHead>Price</TableHead>
                  <TableHead>Payment Status</TableHead>
                  <TableHead>Purchase Date</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {enrollments.map((enrollment) => (
                  <TableRow key={enrollment.id}>
                    <TableCell className="font-medium">
                      {enrollment.student_name}
                    </TableCell>
                    <TableCell className="text-gray-500">
                      {enrollment.student_email}
                    </TableCell>
                    <TableCell>{enrollment.course_title}</TableCell>
                    <TableCell>${enrollment.course_price?.toFixed(2)}</TableCell>
                    <TableCell>
                      <Select
                        value={enrollment.payment_status}
                        onValueChange={(value) => handleStatusChange(enrollment.id, value)}
                      >
                        <SelectTrigger className="w-28">
                          <SelectValue>
                            <Badge
                              variant={enrollment.payment_status === 'paid' ? 'default' : 'secondary'}
                            >
                              {enrollment.payment_status}
                            </Badge>
                          </SelectValue>
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="paid">Paid</SelectItem>
                          <SelectItem value="pending">Pending</SelectItem>
                        </SelectContent>
                      </Select>
                    </TableCell>
                    <TableCell className="text-gray-500">
                      {formatDate(enrollment.purchased_at)}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
