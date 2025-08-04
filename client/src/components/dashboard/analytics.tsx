import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useQuery } from '@tanstack/react-query';
import { apiService } from '@/lib/api';
import { BarChart3, TrendingUp, Users, MessageSquare } from 'lucide-react';

export default function Analytics() {
  const { data: mentors, isLoading: mentorsLoading } = useQuery({
    queryKey: ['/api/personapath/mentors'],
    queryFn: () => apiService.getMentors(),
  });

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Available Mentors</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{mentors?.length || 0}</div>
            <p className="text-xs text-muted-foreground">
              Ready to help with your career journey
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Career Insights</CardTitle>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">AI-Powered</div>
            <p className="text-xs text-muted-foreground">
              Personalized recommendations
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Q&A Support</CardTitle>
            <MessageSquare className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">24/7</div>
            <p className="text-xs text-muted-foreground">
              Ask CareerQ anything
            </p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Users className="h-5 w-5" />
            Available Mentors
          </CardTitle>
          <CardDescription>
            Connect with mentors who can guide your career growth
          </CardDescription>
        </CardHeader>
        <CardContent>
          {mentorsLoading ? (
            <div className="flex items-center justify-center py-8">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
            </div>
          ) : mentors && mentors.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {mentors.map((mentor) => (
                <div key={mentor.id} className="border rounded-lg p-4">
                  <h3 className="font-medium">{mentor.name}</h3>
                  <p className="text-sm text-gray-600 mt-1">{mentor.currentRole}</p>
                  {mentor.department && (
                    <p className="text-sm text-gray-500">{mentor.department}</p>
                  )}
                  
                  {mentor.expertise && mentor.expertise.length > 0 && (
                    <div className="mt-2">
                      <p className="text-xs text-gray-500 mb-1">Expertise:</p>
                      <div className="flex flex-wrap gap-1">
                        {mentor.expertise.slice(0, 3).map((skill) => (
                          <span key={skill} className="text-xs bg-blue-100 text-blue-800 px-2 py-1 rounded">
                            {skill}
                          </span>
                        ))}
                        {mentor.expertise.length > 3 && (
                          <span className="text-xs text-gray-500">
                            +{mentor.expertise.length - 3} more
                          </span>
                        )}
                      </div>
                    </div>
                  )}

                  {mentor.previousRoles && mentor.previousRoles.length > 0 && (
                    <div className="mt-2">
                      <p className="text-xs text-gray-500 mb-1">Career Path:</p>
                      <p className="text-xs text-gray-600">
                        {mentor.previousRoles.slice(-2).join(' → ')} → {mentor.currentRole}
                      </p>
                    </div>
                  )}
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-8 text-gray-500">
              No mentors available at the moment
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <BarChart3 className="h-5 w-5" />
            Your Career Progress
          </CardTitle>
          <CardDescription>
            Track your professional development journey
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div className="flex justify-between items-center">
              <span className="text-sm">Profile Completion</span>
              <span className="text-sm font-medium">85%</span>
            </div>
            <div className="w-full bg-gray-200 rounded-full h-2">
              <div className="bg-primary h-2 rounded-full" style={{ width: '85%' }}></div>
            </div>

            <div className="flex justify-between items-center">
              <span className="text-sm">Skill Development</span>
              <span className="text-sm font-medium">60%</span>
            </div>
            <div className="w-full bg-gray-200 rounded-full h-2">
              <div className="bg-green-500 h-2 rounded-full" style={{ width: '60%' }}></div>
            </div>

            <div className="flex justify-between items-center">
              <span className="text-sm">Career Goal Alignment</span>
              <span className="text-sm font-medium">70%</span>
            </div>
            <div className="w-full bg-gray-200 rounded-full h-2">
              <div className="bg-blue-500 h-2 rounded-full" style={{ width: '70%' }}></div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
