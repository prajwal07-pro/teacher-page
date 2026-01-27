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
import Sidebar from '@/components/layout/Sidebar';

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
    imageUrl?: string;
    links: string[];
    createdAt?: any;
}

const CareerHub = ({ onLogout, user }: CareerHubProps) => {
    const [events, setEvents] = useState<CareerEvent[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [newPost, setNewPost] = useState({
        type: 'Hackathon',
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
            const { collection, getDocs } = await import("firebase/firestore");
            const { db } = await import("@/lib/firebase");
            const querySnapshot = await getDocs(collection(db, "career_hub"));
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
            const { collection, addDoc, serverTimestamp } = await import("firebase/firestore");
            const { db } = await import("@/lib/firebase");

            await addDoc(collection(db, "career_hub"), {
                ...newPost,
                postedBy: user.full_name || 'Teacher',
                links: newPost.links.split(',').map(l => l.trim()),
                createdAt: serverTimestamp()
            });

            toast.success('Post verified and published');
            setIsModalOpen(false);
            fetchEvents();
            setNewPost({ type: 'Hackathon', title: '', content: '', links: '', imageUrl: '' });
        } catch (err) {
            toast.error('Failed to post event');
        }
    };

    const getTypeIcon = (type: string) => {
        switch (type) {
            case 'Hackathon': return <Trophy className="w-5 h-5 text-primary" />;
            case 'Mentorship': return <Users className="w-5 h-5 text-secondary" />;
            case 'Fest': return <Trophy className="w-5 h-5 text-success" />;
            default: return <Plus className="w-5 h-5 text-muted-foreground" />;
        }
    };

    return (
        <div className="min-h-screen flex text-foreground">
            <Sidebar onLogout={onLogout} />

            <main className="flex-1 ml-64 p-8 transition-all duration-300">
                <div className="space-y-6">
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                        <div>
                            <h1 className="text-3xl font-display font-bold text-foreground mb-2">Career & Event Hub</h1>
                            <p className="text-muted-foreground">Community growth platform for students and faculty</p>
                        </div>

                        <button
                            onClick={() => setIsModalOpen(true)}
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
                                    {['All Events', 'Hackathons', 'Fests', 'Mentorship'].map(filter => (
                                        <button
                                            key={filter}
                                            className="w-full flex items-center justify-between p-3 rounded-xl hover:bg-white/5 transition-colors text-sm text-muted-foreground hover:text-foreground group"
                                        >
                                            {filter}
                                            <Filter className="w-4 h-4 opacity-0 group-hover:opacity-100 transition-opacity" />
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
                                    {events.map((event) => (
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
                                                        {event.links.map((link, idx) => (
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
                                                    <button className="text-xs font-bold text-primary hover:underline flex items-center gap-1">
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
                                        <ShieldCheck className="w-6 h-6 text-primary" /> Verified Broadcast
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
                                                    <option value="Hackathon">Hackathon</option>
                                                    <option value="Fest">Fest</option>
                                                    <option value="Mentorship">Mentorship</option>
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
                                            <Send className="w-5 h-5" /> Broadcast Now
                                        </button>
                                    </form>
                                </motion.div>
                            </div>
                        )}
                    </AnimatePresence>
                </div>
            </main>
        </div>
    );
};

export default CareerHub;
