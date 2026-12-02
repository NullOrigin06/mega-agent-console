import {it,expect,vi} from "vitest";
import {render,screen,fireEvent,waitFor} from "@testing-library/react";
import {RotateKeyModal} from "./RotateKeyModal";
import {rotateApiKey} from "../../api";
vi.mock("../../api",()=>({rotateApiKey:vi.fn()}));
it("requires acknowledgement before closing the shown-once key and supports copy",async()=>{
 vi.mocked(rotateApiKey).mockResolvedValue({userId:"u",apiKey:"new-test-key"});
 const copy=vi.fn().mockResolvedValue(undefined);Object.defineProperty(navigator,"clipboard",{configurable:true,value:{writeText:copy}});
 const close=vi.fn();render(<RotateKeyModal session={{userId:"u",email:"a@example.test",apiKey:"old",expiresAt:Date.now()+10000}} onClose={close} onKeyRotated={vi.fn()}/>);
 fireEvent.change(screen.getByLabelText("Confirm Password"),{target:{value:"password"}});fireEvent.click(screen.getByRole("button",{name:"Rotate Key"}));
 await screen.findByLabelText("New API key");expect(screen.getByRole("button",{name:"Done"})).toBeDisabled();
 fireEvent.keyDown(screen.getByRole("dialog"),{key:"Escape"});expect(close).not.toHaveBeenCalled();
 fireEvent.click(screen.getByRole("button",{name:"Copy key"}));await waitFor(()=>expect(copy).toHaveBeenCalledWith("new-test-key"));
 fireEvent.click(screen.getByRole("checkbox",{name:"I have copied it"}));fireEvent.click(screen.getByRole("button",{name:"Done"}));expect(close).toHaveBeenCalled();localStorage.clear();
});
