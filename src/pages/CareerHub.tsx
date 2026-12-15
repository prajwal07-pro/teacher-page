import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
    Trophy,
    Users,
    Plus,
    ExternalLink,
    Clock,
    MapPin,
    ShieldCheck,
    Search,
    Filter,
    Image as ImageIcon,
    Send,
    X
} from 'lucide-react';
import { toast } from 'sonner';
import { collection, getDocs, addDoc, updateDoc, doc, serverTimestamp } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import Sidebar from '@/components/layout/Sidebar';
import { COLLECTIONS } from '@/schema/constants';
import { isValidHttpUrl } from '@/schema/normalize';

interface CareerHubProps {
    onLogout: () => void;
    user: {
        uid: string;
        full_name: string;
        email: string;
        role: string;
        branch: string;
    };
}

interface CareerEvent {
    id: string;
    type: string;
    title: string;
    content: string;
    postedBy: string;
    postedByUid?: string;
    imageUrl?: string;
    links: string[];
    createdAt?: any;
}

const CareerHub = ({ onLogout, user }: CareerHubProps) => {
    const [events, setEvents] = useState<CareerEvent[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [activeFilter, setActiveFilter] = useState('All Events');
    const [selectedEvent, setSelectedEvent] = useState<CareerEvent | null>(null);
    const [editingId, setEditingId] = useState<string | null>(null);
    const [newPost, setNewPost] = useState({
        type: 'hackathon',
        title: '',
        content: '',
        links: '',
        imageUrl: ''
    });

    useEffect(() => {
        fetchEvents();
    }, []);

    const fetchEvents = async () => {
        try {
            const querySnapshot = await getDocs(collection(db, COLLECTIONS.CAREER_HUB));
            const data = querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })) as CareerEvent[];
            setEvents(data);
        } catch (err) {
            console.error('Fetch error:', err);
        } finally {
            setIsLoading(false);
        }
    };

    const handleCreatePost = async (e: React.FormEvent) => {
        e.preventDefault();
        try {
            const validLinks = newPost.links
                .split(',')
                .map((l) => l.trim())
                .filter((l) => l.length > 0 && isValidHttpUrl(l));

            const payload = {
                type: newPost.type.toLowerCase(),
                title: newPost.title.trim(),
                content: newPost.content.trim(),
                imageUrl: newPost.imageUrl.trim() && isValidHttpUrl(newPost.imageUrl.trim()) ? newPost.imageUrl.trim() : '',
                links: validLinks,
                updatedAt: serverTimestamp(),
            };
            if (editingId) await updateDoc(doc(db, COLLECTIONS.CAREER_HUB, editingId), payload);
            else await addDoc(collection(db, COLLECTIONS.CAREER_HUB), {
                ...payload,
                postedByUid: user?.uid || '',
                postedBy: user?.full_name || 'Faculty',
                postedByName: user?.full_name || 'Faculty',
                createdAt: serverTimestamp(),
            });

            toast.success(editingId ? 'Event updated' : 'Event published');
            setEditingId(null);
            setIsModalOpen(false);
            fetchEvents();
            setNewPost({ type: 'hackathon', title: '', content: '', links: '', imageUrl: '' });
        } catch (err) {
            toast.error('Failed to post event');
        }
    };

    const openEdit = (event: CareerEvent) => {
        setEditingId(event.id);
        setNewPost({ type: event.type === 'fest' ? 'techfest' : event.type, title: event.title, content: event.content, imageUrl: event.imageUrl || '', links: (event.links || []).join(', ') });
        setIsModalOpen(true);
    };

    const filteredEvents = events.filter((ev) => {
        if (activeFilter === 'All Events') return true;
        const target = activeFilter.toLowerCase().replace(/s$/, '');
        return String(ev.type || '').toLowerCase().includes(target);
    });

    const getTypeIcon = (type: string) => {
        switch (type) {
            case 'hackathon': return <Trophy className="w-5 h-5 text-primary" />;
            case 'mentorship': return <Users className="w-5 h-5 text-secondary" />;
            case 'techfest': return <Trophy className="w-5 h-5 text-success" />;
            default: return <Plus className="w-5 h-5 text-muted-foreground" />;
        }
    };

    return (
        <div className="min-h-screen flex text-foreground">
            <Sidebar onLogout={onLogout} user={user} />

            <main className="flex-1 lg:ml-64 p-8 transition-all duration-300">
                <div className="space-y-6">
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                        <div>
                            <h1 className="text-3xl font-display font-bold text-foreground mb-2">Career & Event Hub</h1>
                            <p className="text-muted-foreground">Community growth platform for students and faculty</p>
                        </div>

                        <button
                            onClick={() => { setEditingId(null); setNewPost({ type: 'hackathon', title: '', content: '', links: '', imageUrl: '' }); setIsModalOpen(true); }}
                            className="flex items-center gap-2 px-6 py-3 bg-primary text-primary-foreground rounded-2xl font-bold shadow-xl hover:bg-primary/90 transition-all hover:scale-105 active:scale-95"
                        >
                            <Plus className="w-5 h-5" /> Post New Event
                        </button>
                    </div>

                    <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
                        <div className="lg:col-span-1 space-y-4">
                            <div className="glass-card p-6">
                                <h3 className="text-sm font-bold text-primary mb-4 uppercase tracking-wider">Quick Filters</h3>
                                <div className="space-y-2">
                                    {['All Events', 'Hackathons', 'Fests', 'Mentorship', 'Workshops'].map(filter => (
                                        <button
                                            key={filter}
                                            onClick={() => setActiveFilter(filter)}
                                            className={`w-full flex items-center justify-between p-3 rounded-xl transition-colors text-sm group ${
                                                activeFilter === filter
                                                    ? 'bg-primary/15 text-primary font-semibold'
                                                    : 'hover:bg-white/5 text-muted-foreground hover:text-foreground'
                                            }`}
                                        >
                                            {filter}
                                            <Filter className="w-4 h-4 opacity-70" />
                                        </button>
                                    ))}
                                </div>
                            </div>

                            <div className="glass-card p-6 bg-primary/5 border-primary/20">
                                <div className="flex items-center gap-2 text-primary mb-3">
                                    <ShieldCheck className="w-5 h-5" />
                                    <span className="font-bold text-sm">Verified Channel</span>
                                </div>
                                <p className="text-xs text-muted-foreground leading-relaxed">
                                    All posts are verified via Biometric Face-ID. Only faculty and seniors can broadcast here.
                                </p>
                            </div>
                        </div>

                        <div className="lg:col-span-3 space-y-6">
                            {isLoading ? (
                                <div className="flex justify-center py-20">
                                    <div className="w-10 h-10 border-4 border-primary border-t-transparent rounded-full animate-spin" />
                                </div>
                            ) : (
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                    {filteredEvents.map((event) => (
                                        <motion.div
                                            layout
                                            key={event.id}
                                            initial={{ opacity: 0, y: 20 }}
                                            animate={{ opacity: 1, y: 0 }}
                                            className="glass-card overflow-hidden flex flex-col group"
                                        >
                                            <div className="relative h-48 overflow-hidden bg-white/5">
                                                {event.imageUrl ? (
                                                    <img
                                                        src={event.imageUrl}
                                                        alt={event.title}
                                                        className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
                                                    />
                                                ) : (
                                                    <div className="w-full h-full flex items-center justify-center text-muted-foreground opacity-20">
                                                        <ImageIcon className="w-12 h-12" />
                                                    </div>
                                                )}
                                                <div className="absolute top-4 left-4 px-3 py-1 bg-black/60 backdrop-blur-md rounded-full flex items-center gap-2 border border-white/10 text-xs font-bold text-white uppercase tracking-wider">
                                                    {getTypeIcon(event.type)}
                                                    {event.type}
                                                </div>
                                            </div>

                                            <div className="p-6 flex-1 flex flex-col">
                                                <div className="flex items-center justify-between mb-2">
                                                    <span className="text-[10px] text-primary font-bold tracking-widest uppercase">Verified Broadcast</span>
                                                    <span className="text-[10px] text-muted-foreground italic">By {event.postedBy}</span>
                                                </div>
                                                <h3 className="text-xl font-bold mb-3 group-hover:text-primary transition-colors">{event.title}</h3>
                                                <p className="text-sm text-muted-foreground line-clamp-3 mb-6 flex-1">
                                                    {event.content}
                                                </p>

                                                <div className="pt-4 border-t border-border/50 flex items-center justify-between">
                                                    <div className="flex gap-2">
                                                        {(event.links || []).filter(Boolean).map((link, idx) => (
                                                            <a
                                                                key={idx}
                                                                href={link}
                                                                target="_blank"
                                                                rel="noopener noreferrer"
                                                                className="p-2 bg-white/5 hover:bg-primary/20 rounded-lg text-muted-foreground hover:text-primary transition-all"
                                                            >
                                                                <ExternalLink className="w-4 h-4" />
                                                            </a>
                                                        ))}
                                                    </div>
                                                    {event.postedByUid === user?.uid && <button onClick={() => openEdit(event)} className="text-xs font-bold text-primary hover:underline">Edit event</button>}
                                                    <button
                                                        onClick={() => setSelectedEvent(event)}
                                                        className="text-xs font-bold text-primary hover:underline flex items-center gap-1"
                                                    >
                                                        Read Full Details <Plus className="w-3 h-3" />
                                                    </button>
                                                </div>
                                            </div>
                                        </motion.div>
                                    ))}
                                </div>
                            )}
                        </div>
                    </div>

                    <AnimatePresence>
                        {isModalOpen && (
                            <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
                                <motion.div
                                    initial={{ opacity: 0 }}
                                    animate={{ opacity: 1 }}
                                    exit={{ opacity: 0 }}
                                    onClick={() => setIsModalOpen(false)}
                                    className="absolute inset-0 bg-black/60 backdrop-blur-sm"
                                />
                                <motion.div
                                    initial={{ scale: 0.9, opacity: 0 }}
                                    animate={{ scale: 1, opacity: 1 }}
                                    exit={{ scale: 0.9, opacity: 0 }}
                                    className="relative glass-card p-8 max-w-2xl w-full max-h-[90vh] overflow-y-auto"
                                >
                                    <button
                                        onClick={() => setIsModalOpen(false)}
                                        className="absolute top-4 right-4 p-2 hover:bg-white/10 rounded-full transition-colors"
                                    >
                                        <X className="w-5 h-5" />
                                    </button>

                                    <h2 className="text-2xl font-bold mb-6 flex items-center gap-3">
                                        <ShieldCheck className="w-6 h-6 text-primary" /> {editingId ? 'Edit Event' : 'Verified Broadcast'}
                                    </h2>

                                    <form onSubmit={handleCreatePost} className="space-y-4">
                                        <div className="grid grid-cols-2 gap-4">
                                            <div className="space-y-1">
                                                <label className="text-xs font-bold text-muted-foreground ml-1">TYPE</label>
                                                <select
                                                    value={newPost.type}
                                                    onChange={(e) => setNewPost({ ...newPost, type: e.target.value })}
                                                    className="w-full bg-white/5 border border-border/50 rounded-xl p-3 text-sm focus:ring-1 focus:ring-primary outline-none"
                                                >
                                                    <option value="hackathon">Hackathon</option>
                                                    <option value="techfest">Fest</option>
                                                    <option value="mentorship">Mentorship</option>
                                                </select>
                                            </div>
                                            <div className="space-y-1">
                                                <label className="text-xs font-bold text-muted-foreground ml-1">IMAGE URL</label>
                                                <input
                                                    type="text"
                                                    value={newPost.imageUrl}
                                                    onChange={(e) => setNewPost({ ...newPost, imageUrl: e.target.value })}
                                                    placeholder="https://images.unsplash.com/..."
                                                    className="w-full bg-white/5 border border-border/50 rounded-xl p-3 text-sm focus:ring-1 focus:ring-primary outline-none"
                                                />
                                            </div>
                                        </div>

                                        <div className="space-y-1">
                                            <label className="text-xs font-bold text-muted-foreground ml-1">EVENT TITLE</label>
                                            <input
                                                required
                                                type="text"
                                                value={newPost.title}
                                                onChange={(e) => setNewPost({ ...newPost, title: e.target.value })}
                                                className="w-full bg-white/5 border border-border/50 rounded-xl p-3 text-sm focus:ring-1 focus:ring-primary outline-none"
                                            />
                                        </div>

                                        <div className="space-y-1">
                                            <label className="text-xs font-bold text-muted-foreground ml-1">DETAILS</label>
                                            <textarea
                                                required
                                                rows={4}
                                                value={newPost.content}
                                                onChange={(e) => setNewPost({ ...newPost, content: e.target.value })}
                                                className="w-full bg-white/5 border border-border/50 rounded-xl p-3 text-sm focus:ring-1 focus:ring-primary outline-none resize-none"
                                            />
                                        </div>

                                        <div className="space-y-1">
                                            <label className="text-xs font-bold text-muted-foreground ml-1">LINKS (Comma separated)</label>
                                            <input
                                                type="text"
                                                value={newPost.links}
                                                onChange={(e) => setNewPost({ ...newPost, links: e.target.value })}
                                                placeholder="https://link1.com, https://link2.com"
                                                className="w-full bg-white/5 border border-border/50 rounded-xl p-3 text-sm focus:ring-1 focus:ring-primary outline-none"
                                            />
                                        </div>

                                        <button
                                            type="submit"
                                            className="w-full py-4 bg-primary text-primary-foreground font-bold rounded-xl mt-6 flex items-center justify-center gap-2 hover:bg-primary/90 transition-all hover:scale-[1.02]"
                                        >
                                            <Send className="w-5 h-5" /> {editingId ? 'Save Changes' : 'Broadcast Now'}
                                        </button>
                                    </form>
                                </motion.div>
                            </div>
                        )}
                    </AnimatePresence>

                    {selectedEvent && (
                        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm" onClick={() => setSelectedEvent(null)}>
                            <div className="glass-card max-w-lg w-full p-6 space-y-4" onClick={(e) => e.stopPropagation()}>
                                <div className="flex items-start justify-between gap-4">
                                    <div>
                                        <span className="text-xs uppercase font-bold text-primary">{selectedEvent.type}</span>
                                        <h2 className="text-xl font-bold mt-1">{selectedEvent.title}</h2>
                                        <p className="text-xs text-muted-foreground">Posted by {selectedEvent.postedBy}</p>
                                    </div>
                                    <button onClick={() => setSelectedEvent(null)} className="p-1.5 rounded-lg hover:bg-white/10">
                                        <X className="w-4 h-4" />
                                    </button>
                                </div>
                                <p className="text-sm text-muted-foreground whitespace-pre-wrap">{selectedEvent.content}</p>
                                {(selectedEvent.links || []).filter(Boolean).length > 0 && (
                                    <div className="flex flex-wrap gap-2 pt-2">
                                        {selectedEvent.links.filter(Boolean).map((l, i) => (
                                            <a key={i} href={l} target="_blank" rel="noopener noreferrer" className="text-xs text-primary hover:underline flex items-center gap-1">
                                                <ExternalLink className="w-3 h-3" /> {l}
                                            </a>
                                        ))}
                                    </div>
                                )}
                            </div>
                        </div>
                    )}
                </div>
            </main>
        </div>
    );
};

export default CareerHub;
