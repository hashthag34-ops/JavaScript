import Header from "./Header";
import Footer from "../Footer";
import '@/css/style.css';

export default function Layout({ children }) {
  return (
    <div>
      <Header />
      <main style={{ padding: "1rem" }}>{children}</main>
      <Footer />
    </div>
  );
}
