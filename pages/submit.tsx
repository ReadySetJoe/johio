import { useState } from "react";
import { GetServerSideProps } from "next";
import { getServerSession } from "next-auth/next";
import { authOptions } from "./api/auth/[...nextauth]";
import Head from "next/head";
import Link from "next/link";
import axios from "axios";

export default function Submit() {
  const [formData, setFormData] = useState({
    type: "QUESTION",
    title: "",
    content: "",
    mediaUrl: "",
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);

    try {
      await axios.post("/api/submissions", {
        ...formData,
        mediaUrl: formData.mediaUrl || null,
      });

      setSubmitted(true);
      setFormData({
        type: "QUESTION",
        title: "",
        content: "",
        mediaUrl: "",
      });
    } catch (error) {
      console.error("Error submitting:", error);
      alert("Error submitting. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleChange = (
    e: React.ChangeEvent<
      HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement
    >
  ) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  if (submitted) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-purple-900 via-blue-900 to-indigo-900 flex items-center justify-center">
        <Head>
          <title>Submission Sent - JoePowers Subscriber Hub</title>
        </Head>

        <div className="bg-white/10 backdrop-blur-md rounded-2xl p-8 max-w-md w-full mx-4 border border-white/20 text-center">
          <div className="text-green-400 mb-4">
            <CheckIcon />
          </div>
          <h1 className="text-2xl font-bold text-white mb-4">
            Submission Sent!
          </h1>
          <p className="text-gray-300 mb-6">
            Your submission has been received and will be reviewed soon.
          </p>
          <div className="space-y-4">
            <button
              onClick={() => setSubmitted(false)}
              className="block w-full bg-purple-600 hover:bg-purple-700 text-white font-semibold py-3 px-6 rounded-lg transition-colors duration-200"
            >
              Submit Another
            </button>
            <Link
              href="/rewards"
              className="block w-full bg-gray-600 hover:bg-gray-700 text-white font-semibold py-3 px-6 rounded-lg transition-colors duration-200 text-center"
            >
              Back to Rewards
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-900 via-blue-900 to-indigo-900">
      <Head>
        <title>Submit Content - JoePowers Subscriber Hub</title>
      </Head>

      <div className="container mx-auto px-4 py-8">
        <Link
          href="/rewards"
          className="bg-purple-600 hover:bg-purple-700 text-white px-4 py-2 rounded-lg transition-colors duration-200"
        >
          ← Back to Rewards
        </Link>
        <header className="text-center my-12">
          <div className="flex justify-between items-center mb-6">
            <h1 className="text-4xl font-bold text-white">Submit Content</h1>
            <div></div>
          </div>
          <p className="text-gray-300">
            Submit questions, topics, or media for joepowers to review on stream
          </p>
        </header>

        <div className="max-w-2xl mx-auto">
          <form
            onSubmit={handleSubmit}
            className="bg-white/10 backdrop-blur-md rounded-2xl p-8 border border-white/20"
          >
            <div className="space-y-6">
              <div>
                <label
                  htmlFor="type"
                  className="block text-sm font-medium text-white mb-2"
                >
                  Submission Type
                </label>
                <select
                  id="type"
                  name="type"
                  value={formData.type}
                  onChange={handleChange}
                  className="w-full px-4 py-3 bg-white/10 border border-white/20 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-purple-500"
                  required
                >
                  <option value="QUESTION">Question</option>
                  <option value="TOPIC">Topic Discussion</option>
                  <option value="MEDIA">Media Link</option>
                  <option value="SUGGESTION">Suggestion</option>
                </select>
              </div>

              <div>
                <label
                  htmlFor="title"
                  className="block text-sm font-medium text-white mb-2"
                >
                  Title
                </label>
                <input
                  type="text"
                  id="title"
                  name="title"
                  value={formData.title}
                  onChange={handleChange}
                  placeholder="Brief title for your submission"
                  className="w-full px-4 py-3 bg-white/10 border border-white/20 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-purple-500"
                  required
                  maxLength={200}
                />
              </div>

              <div>
                <label
                  htmlFor="content"
                  className="block text-sm font-medium text-white mb-2"
                >
                  Content
                </label>
                <textarea
                  id="content"
                  name="content"
                  value={formData.content}
                  onChange={handleChange}
                  placeholder="Describe your question, topic, or suggestion in detail..."
                  rows={6}
                  className="w-full px-4 py-3 bg-white/10 border border-white/20 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-purple-500 resize-none"
                  required
                  maxLength={2000}
                />
                <div className="text-right text-sm text-gray-400 mt-1">
                  {formData.content.length}/2000
                </div>
              </div>

              {formData.type === "MEDIA" && (
                <div>
                  <label
                    htmlFor="mediaUrl"
                    className="block text-sm font-medium text-white mb-2"
                  >
                    Media URL (Optional)
                  </label>
                  <input
                    type="url"
                    id="mediaUrl"
                    name="mediaUrl"
                    value={formData.mediaUrl}
                    onChange={handleChange}
                    placeholder="https://example.com/video-or-image"
                    className="w-full px-4 py-3 bg-white/10 border border-white/20 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-purple-500"
                  />
                </div>
              )}

              <div className="pt-4">
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full bg-purple-600 hover:bg-purple-700 disabled:bg-purple-800 text-white font-semibold py-3 px-6 rounded-lg transition-colors duration-200"
                >
                  {isSubmitting ? "Submitting..." : "Submit"}
                </button>
              </div>
            </div>
          </form>

          <div className="mt-8 bg-white/5 backdrop-blur-md rounded-2xl p-6 border border-white/10">
            <h3 className="text-lg font-semibold text-white mb-3">
              Submission Guidelines
            </h3>
            <ul className="text-gray-300 text-sm space-y-2">
              <li>• Questions should be clear and specific</li>
              <li>• Topics should be relevant to stream content</li>
              <li>• Media links should be appropriate and working</li>
              <li>• All submissions are reviewed before being featured</li>
              <li>• Subscribers get priority for featured content</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}

function CheckIcon() {
  return (
    <svg className="w-16 h-16 mx-auto" fill="currentColor" viewBox="0 0 20 20">
      <path
        fillRule="evenodd"
        d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z"
        clipRule="evenodd"
      />
    </svg>
  );
}

export const getServerSideProps: GetServerSideProps = async context => {
  const session = await getServerSession(context.req, context.res, authOptions);

  if (!session) {
    return {
      redirect: {
        destination: "/login",
        permanent: false,
      },
    };
  }

  return {
    props: {
      session,
    },
  };
};
