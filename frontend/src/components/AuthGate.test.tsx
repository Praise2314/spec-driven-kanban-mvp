import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { AuthGate } from "@/components/AuthGate";

beforeEach(() => {
  sessionStorage.clear();
});

describe("AuthGate", () => {
  it("shows sign-in first and rejects invalid credentials", async () => {
    render(<AuthGate />);

    const username = await screen.findByLabelText("Username");
    await userEvent.type(username, "wrong");
    await userEvent.type(screen.getByLabelText("Password"), "wrong");
    await userEvent.click(screen.getByRole("button", { name: "Sign in" }));

    expect(screen.getByRole("alert")).toHaveTextContent(
      "Invalid username or password."
    );
  });

  it("shows the board for dummy credentials and logs out", async () => {
    render(<AuthGate />);

    await userEvent.type(await screen.findByLabelText("Username"), "user");
    await userEvent.type(screen.getByLabelText("Password"), "password");
    await userEvent.click(screen.getByRole("button", { name: "Sign in" }));

    expect(
      await screen.findByRole("heading", { name: "Kanban Studio" })
    ).toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: "Log out" }));

    expect(screen.getByRole("heading", { name: "Sign in" })).toBeInTheDocument();
  });
});
