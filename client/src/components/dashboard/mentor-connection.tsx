
import { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useQuery } from '@tanstack/react-query';
import { apiService } from '@/lib/api';
import { Users, MessageSquare, Calendar, Filter } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

export default function MentorConnection() {
  const [departmentFilter, setDepartmentFilter] = useState('all-departments');
  const [expertiseFilter, setExpertiseFilter] = useState('all-expertise');
  const { toast } = useToast();

  const { data: mentors, isLoading } = useQuery({
    queryKey: ['/api/personapath/mentors', { department: departmentFilter, expertise: expertiseFilter }],
    queryFn: () => apiService.getMentors({ 
      department: (departmentFilter && departmentFilter !== 'all-departments') ? departmentFilter : undefined, 
      expertise: (expertiseFilter && expertiseFilter !== 'all-expertise') ? expertiseFilter : undefined 
    }),
  });

  const handleConnectMentor = (mentorId: string, mentorName: string) => {
    toast({
      title: "Connection Request Sent",
      description: `Your request to connect with ${mentorName} has been sent. They will be notified and can accept your request.`,
    });
  };

  const departments = Array.from(new Set(mentors?.map(m => m.department).filter(Boolean))) as string[];
  const allExpertise = Array.from(new Set(mentors?.flatMap(m => m.expertise || []))).filter(Boolean) as string[];

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Users className="h-5 w-5" />
            Connect with Mentors
          </CardTitle>
          <CardDescription>
            Find experienced professionals who can guide your career journey and provide valuable insights.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex gap-4">
            <Select value={departmentFilter} onValueChange={setDepartmentFilter}>
              <SelectTrigger className="w-48">
                <SelectValue placeholder="All Departments" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all-departments">All Departments</SelectItem>
                {departments.map((dept) => (
                  <SelectItem key={dept} value={dept}>{dept}</SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select value={expertiseFilter} onValueChange={setExpertiseFilter}>
              <SelectTrigger className="w-48">
                <SelectValue placeholder="All Expertise" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all-expertise">All Expertise</SelectItem>
                {allExpertise.map((expertise) => (
                  <SelectItem key={expertise} value={expertise}>{expertise}</SelectItem>
                ))}
              </SelectContent>
            </Select>

            {((departmentFilter && departmentFilter !== 'all-departments') || (expertiseFilter && expertiseFilter !== 'all-expertise')) && (
              <Button
                variant="outline"
                onClick={() => {
                  setDepartmentFilter('all-departments');
                  setExpertiseFilter('all-expertise');
                }}
              >
                Clear Filters
              </Button>
            )}
          </div>
        </CardContent>
      </Card>

      <div className="space-y-4">
        {isLoading ? (
          <div className="flex items-center justify-center py-8">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
          </div>
        ) : mentors && mentors.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {mentors.map((mentor) => (
              <Card key={mentor.id} className="hover:shadow-md transition-shadow">
                <CardHeader>
                  <div className="flex justify-between items-start">
                    <div>
                      <CardTitle className="text-lg">{mentor.name}</CardTitle>
                      <CardDescription className="mt-1">
                        {mentor.currentRole}
                      </CardDescription>
                    </div>
                  </div>
                  {mentor.department && (
                    <Badge variant="secondary" className="w-fit">
                      {mentor.department}
                    </Badge>
                  )}
                </CardHeader>
                <CardContent className="space-y-4">
                  {mentor.expertise && mentor.expertise.length > 0 && (
                    <div>
                      <h4 className="text-sm font-medium text-gray-700 mb-2">Expertise:</h4>
                      <div className="flex flex-wrap gap-1">
                        {mentor.expertise.slice(0, 4).map((skill) => (
                          <Badge key={skill} variant="outline" className="text-xs">
                            {skill}
                          </Badge>
                        ))}
                        {mentor.expertise.length > 4 && (
                          <Badge variant="outline" className="text-xs">
                            +{mentor.expertise.length - 4} more
                          </Badge>
                        )}
                      </div>
                    </div>
                  )}

                  {mentor.previousRoles && mentor.previousRoles.length > 0 && (
                    <div>
                      <h4 className="text-sm font-medium text-gray-700 mb-1">Career Path:</h4>
                      <p className="text-sm text-gray-600">
                        {mentor.previousRoles.slice(-2).join(' → ')} → {mentor.currentRole}
                      </p>
                    </div>
                  )}

                  <div className="flex gap-2 pt-2">
                    <Button 
                      size="sm" 
                      className="flex-1"
                      onClick={() => handleConnectMentor(mentor.id, mentor.name)}
                    >
                      <MessageSquare className="h-4 w-4 mr-1" />
                      Connect
                    </Button>
                    <Button size="sm" variant="outline">
                      <Calendar className="h-4 w-4 mr-1" />
                      Schedule
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        ) : (
          <Card>
            <CardContent className="text-center py-8">
              <div className="text-gray-500">
                No mentors found matching your criteria.
              </div>
              {((departmentFilter && departmentFilter !== 'all-departments') || (expertiseFilter && expertiseFilter !== 'all-expertise')) && (
                <Button
                  variant="outline"
                  className="mt-4"
                  onClick={() => {
                    setDepartmentFilter('all-departments');
                    setExpertiseFilter('all-expertise');
                  }}
                >
                  Clear Filters
                </Button>
              )}
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}
