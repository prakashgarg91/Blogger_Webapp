import React, { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { 
  Users, UserPlus, Settings, Shield, 
  Mail, MoreHorizontal, Search, Filter,
  Check, X, Clock, AlertCircle, Crown,
  Edit, Trash2, Eye, MessageSquare
} from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '../ui/Card'
import { Button } from '../ui/Button'
import { Input } from '../ui/Input'
import { Select } from '../ui/Select'
import { Badge } from '../ui/Badge'
import { Modal } from '../ui/Modal'
import { Tabs } from '../ui/Tabs'
import { Avatar } from '../ui/Avatar'
import { useAuth } from '../../hooks/useAuth'

const TeamManagement = () => {
  const { user } = useAuth()
  const [activeTab, setActiveTab] = useState('members')
  const [teamMembers, setTeamMembers] = useState([])
  const [pendingInvites, setPendingInvites] = useState([])
  const [roles, setRoles] = useState([])
  const [showInviteModal, setShowInviteModal] = useState(false)
  const [showRoleModal, setShowRoleModal] = useState(false)
  const [selectedMember, setSelectedMember] = useState(null)
  const [searchQuery, setSearchQuery] = useState('')
  const [filterRole, setFilterRole] = useState('all')

  useEffect(() => {
    fetchTeamData()
  }, [])

  const fetchTeamData = async () => {
    // Simulate API call
    const mockMembers = [
      {
        id: 1,
        name: 'John Doe',
        email: 'john@example.com',
        role: 'admin',
        avatar: null,
        status: 'active',
        joinDate: '2024-01-15',
        lastActive: '2024-01-20',
        permissions: ['read', 'write', 'delete', 'admin']
      },
      {
        id: 2,
        name: 'Jane Smith',
        email: 'jane@example.com',
        role: 'editor',
        avatar: null,
        status: 'active',
        joinDate: '2024-02-01',
        lastActive: '2024-01-19',
        permissions: ['read', 'write', 'comment']
      },
      {
        id: 3,
        name: 'Bob Johnson',
        email: 'bob@example.com',
        role: 'contributor',
        avatar: null,
        status: 'inactive',
        joinDate: '2024-02-15',
        lastActive: '2024-01-10',
        permissions: ['read', 'comment']
      }
    ]

    const mockPendingInvites = [
      {
        id: 1,
        email: 'alice@example.com',
        role: 'editor',
        invitedBy: 'John Doe',
        inviteDate: '2024-01-18',
        expiresAt: '2024-01-25'
      },
      {
        id: 2,
        email: 'charlie@example.com',
        role: 'contributor',
        invitedBy: 'Jane Smith',
        inviteDate: '2024-01-19',
        expiresAt: '2024-01-26'
      }
    ]

    const mockRoles = [
      {
        id: 'admin',
        name: 'Admin',
        description: 'Full access to all features and settings',
        permissions: ['read', 'write', 'delete', 'admin', 'invite', 'manage_roles'],
        color: 'red',
        memberCount: 1
      },
      {
        id: 'editor',
        name: 'Editor',
        description: 'Can create, edit, and publish content',
        permissions: ['read', 'write', 'comment', 'publish'],
        color: 'blue',
        memberCount: 1
      },
      {
        id: 'contributor',
        name: 'Contributor',
        description: 'Can create and edit own content',
        permissions: ['read', 'write', 'comment'],
        color: 'green',
        memberCount: 1
      },
      {
        id: 'viewer',
        name: 'Viewer',
        description: 'Read-only access to content',
        permissions: ['read'],
        color: 'gray',
        memberCount: 0
      }
    ]

    setTeamMembers(mockMembers)
    setPendingInvites(mockPendingInvites)
    setRoles(mockRoles)
  }

  const inviteUser = async (email, role) => {
    const newInvite = {
      id: Date.now(),
      email,
      role,
      invitedBy: user.name,
      inviteDate: new Date().toISOString().split('T')[0],
      expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]
    }
    setPendingInvites(prev => [...prev, newInvite])
    setShowInviteModal(false)
  }

  const resendInvite = (inviteId) => {
    // Simulate resending invite
    console.log('Resending invite:', inviteId)
  }

  const cancelInvite = (inviteId) => {
    setPendingInvites(prev => prev.filter(invite => invite.id !== inviteId))
  }

  const updateMemberRole = (memberId, newRole) => {
    setTeamMembers(prev => prev.map(member => 
      member.id === memberId ? { ...member, role: newRole } : member
    ))
  }

  const removeMember = (memberId) => {
    setTeamMembers(prev => prev.filter(member => member.id !== memberId))
  }

  const getRoleColor = (role) => {
    const roleData = roles.find(r => r.id === role)
    return roleData?.color || 'gray'
  }

  const getRoleName = (role) => {
    const roleData = roles.find(r => r.id === role)
    return roleData?.name || role
  }

  const filteredMembers = teamMembers.filter(member => {
    const matchesSearch = member.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         member.email.toLowerCase().includes(searchQuery.toLowerCase())
    const matchesRole = filterRole === 'all' || member.role === filterRole
    return matchesSearch && matchesRole
  })

  const tabs = [
    { id: 'members', label: 'Team Members', icon: Users },
    { id: 'invites', label: 'Pending Invites', icon: Mail },
    { id: 'roles', label: 'Roles & Permissions', icon: Shield }
  ]

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Team Management</h1>
          <p className="text-gray-600 mt-1">Manage team members, roles, and permissions</p>
        </div>
        <Button onClick={() => setShowInviteModal(true)}>
          <UserPlus className="w-4 h-4 mr-2" />
          Invite Member
        </Button>
      </div>

      {/* Team Overview Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Total Members</p>
                <p className="text-2xl font-bold">{teamMembers.length}</p>
              </div>
              <Users className="w-8 h-8 text-blue-500" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Active</p>
                <p className="text-2xl font-bold text-green-600">
                  {teamMembers.filter(m => m.status === 'active').length}
                </p>
              </div>
              <Check className="w-8 h-8 text-green-500" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Pending Invites</p>
                <p className="text-2xl font-bold text-yellow-600">{pendingInvites.length}</p>
              </div>
              <Clock className="w-8 h-8 text-yellow-500" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Roles</p>
                <p className="text-2xl font-bold">{roles.length}</p>
              </div>
              <Shield className="w-8 h-8 text-purple-500" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Tabs */}
      <Tabs activeTab={activeTab} onTabChange={setActiveTab} tabs={tabs} />

      {/* Members Tab */}
      {activeTab === 'members' && (
        <div className="space-y-4">
          {/* Search and Filter */}
          <div className="flex gap-4">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
              <Input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search members..."
                className="pl-10"
              />
            </div>
            <Select value={filterRole} onValueChange={setFilterRole}>
              <option value="all">All Roles</option>
              {roles.map(role => (
                <option key={role.id} value={role.id}>{role.name}</option>
              ))}
            </Select>
          </div>

          {/* Members List */}
          <Card>
            <CardContent className="p-0">
              <div className="divide-y divide-gray-200">
                {filteredMembers.map(member => (
                  <motion.div
                    key={member.id}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    className="p-6 hover:bg-gray-50"
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-4">
                        <Avatar
                          src={member.avatar}
                          alt={member.name}
                          fallback={member.name.split(' ').map(n => n[0]).join('')}
                        />
                        <div>
                          <div className="flex items-center gap-2">
                            <h3 className="font-medium text-gray-900">{member.name}</h3>
                            {member.role === 'admin' && (
                              <Crown className="w-4 h-4 text-yellow-500" />
                            )}
                          </div>
                          <p className="text-sm text-gray-600">{member.email}</p>
                          <div className="flex items-center gap-4 mt-1 text-xs text-gray-500">
                            <span>Joined {member.joinDate}</span>
                            <span>Last active {member.lastActive}</span>
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-3">
                        <Badge variant={member.status === 'active' ? 'success' : 'warning'}>
                          {member.status}
                        </Badge>
                        <Badge variant={getRoleColor(member.role)}>
                          {getRoleName(member.role)}
                        </Badge>
                        
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => {
                            setSelectedMember(member)
                            setShowRoleModal(true)
                          }}
                        >
                          <Settings className="w-4 h-4" />
                        </Button>
                      </div>
                    </div>
                  </motion.div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Pending Invites Tab */}
      {activeTab === 'invites' && (
        <Card>
          <CardContent className="p-0">
            <div className="divide-y divide-gray-200">
              {pendingInvites.map(invite => (
                <div key={invite.id} className="p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="font-medium text-gray-900">{invite.email}</h3>
                      <p className="text-sm text-gray-600">
                        Invited as {getRoleName(invite.role)} by {invite.invitedBy}
                      </p>
                      <p className="text-xs text-gray-500 mt-1">
                        Sent {invite.inviteDate} • Expires {invite.expiresAt}
                      </p>
                    </div>
                    
                    <div className="flex items-center gap-2">
                      <Badge variant="warning">
                        <Clock className="w-3 h-3 mr-1" />
                        Pending
                      </Badge>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => resendInvite(invite.id)}
                      >
                        Resend
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => cancelInvite(invite.id)}
                      >
                        <X className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>
                </div>
              ))}
              
              {pendingInvites.length === 0 && (
                <div className="p-12 text-center">
                  <Mail className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                  <h3 className="text-lg font-medium text-gray-900 mb-2">No pending invites</h3>
                  <p className="text-gray-600 mb-4">All team member invitations have been accepted or expired.</p>
                  <Button onClick={() => setShowInviteModal(true)}>
                    <UserPlus className="w-4 h-4 mr-2" />
                    Invite New Member
                  </Button>
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Roles Tab */}
      {activeTab === 'roles' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {roles.map(role => (
            <Card key={role.id}>
              <CardHeader>
                <CardTitle className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Badge variant={role.color}>{role.name}</Badge>
                    <span className="text-sm text-gray-500">
                      {role.memberCount} member{role.memberCount !== 1 ? 's' : ''}
                    </span>
                  </div>
                  <Button variant="outline" size="sm">
                    <Edit className="w-4 h-4" />
                  </Button>
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-gray-600 mb-4">{role.description}</p>
                
                <div>
                  <h4 className="font-medium text-gray-900 mb-2">Permissions</h4>
                  <div className="flex flex-wrap gap-1">
                    {role.permissions.map(permission => (
                      <Badge key={permission} variant="secondary" size="sm">
                        {permission.replace('_', ' ')}
                      </Badge>
                    ))}
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Invite Modal */}
      <InviteModal
        isOpen={showInviteModal}
        onClose={() => setShowInviteModal(false)}
        onInvite={inviteUser}
        roles={roles}
      />

      {/* Role Management Modal */}
      <RoleManagementModal
        isOpen={showRoleModal}
        onClose={() => setShowRoleModal(false)}
        member={selectedMember}
        roles={roles}
        onUpdateRole={updateMemberRole}
        onRemoveMember={removeMember}
      />
    </div>
  )
}

const InviteModal = ({ isOpen, onClose, onInvite, roles }) => {
  const [email, setEmail] = useState('')
  const [role, setRole] = useState('contributor')
  const [message, setMessage] = useState('')

  const handleInvite = () => {
    if (email && role) {
      onInvite(email, role)
      setEmail('')
      setRole('contributor')
      setMessage('')
    }
  }

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Invite Team Member">
      <div className="space-y-4">
        <Input
          label="Email Address"
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="colleague@example.com"
        />
        
        <Select
          label="Role"
          value={role}
          onValueChange={setRole}
        >
          {roles.filter(r => r.id !== 'admin').map(role => (
            <option key={role.id} value={role.id}>
              {role.name} - {role.description}
            </option>
          ))}
        </Select>
        
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Personal Message (Optional)
          </label>
          <textarea
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="Welcome to our team!"
            className="w-full p-2 border border-gray-300 rounded-md"
            rows={3}
          />
        </div>
        
        <div className="flex justify-end gap-2 pt-4">
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button onClick={handleInvite} disabled={!email}>
            Send Invitation
          </Button>
        </div>
      </div>
    </Modal>
  )
}

const RoleManagementModal = ({ isOpen, onClose, member, roles, onUpdateRole, onRemoveMember }) => {
  const [selectedRole, setSelectedRole] = useState(member?.role || '')

  useEffect(() => {
    if (member) {
      setSelectedRole(member.role)
    }
  }, [member])

  const handleUpdateRole = () => {
    if (member && selectedRole !== member.role) {
      onUpdateRole(member.id, selectedRole)
    }
    onClose()
  }

  const handleRemoveMember = () => {
    if (member && window.confirm(`Are you sure you want to remove ${member.name} from the team?`)) {
      onRemoveMember(member.id)
      onClose()
    }
  }

  if (!member) return null

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Manage Team Member">
      <div className="space-y-6">
        <div className="flex items-center space-x-4">
          <Avatar
            src={member.avatar}
            alt={member.name}
            fallback={member.name.split(' ').map(n => n[0]).join('')}
            size="lg"
          />
          <div>
            <h3 className="font-medium text-gray-900">{member.name}</h3>
            <p className="text-sm text-gray-600">{member.email}</p>
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Current Role
          </label>
          <Select
            value={selectedRole}
            onValueChange={setSelectedRole}
          >
            {roles.map(role => (
              <option key={role.id} value={role.id}>
                {role.name} - {role.description}
              </option>
            ))}
          </Select>
        </div>

        <div>
          <h4 className="font-medium text-gray-900 mb-2">Current Permissions</h4>
          <div className="flex flex-wrap gap-1">
            {member.permissions.map(permission => (
              <Badge key={permission} variant="secondary" size="sm">
                {permission.replace('_', ' ')}
              </Badge>
            ))}
          </div>
        </div>

        <div className="flex justify-between pt-4">
          <Button
            variant="outline"
            onClick={handleRemoveMember}
            className="text-red-600 hover:text-red-700"
          >
            <Trash2 className="w-4 h-4 mr-2" />
            Remove Member
          </Button>
          
          <div className="flex gap-2">
            <Button variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button onClick={handleUpdateRole}>
              Update Role
            </Button>
          </div>
        </div>
      </div>
    </Modal>
  )
}

export default TeamManagement